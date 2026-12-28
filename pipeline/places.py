"""Collect the useful places around the dive sites from OpenStreetMap, as a CSV file for the `places` table."""

import argparse
import csv
import json
import sys
from datetime import date
from http.client import HTTPException
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

API_URL = "https://overpass-api.de/api/interpreter"
# The server refuses requests without a name; this one identifies nobody.
USER_AGENT = "places-loader/1.0"
TIMEOUT_S = 300
# Switzerland and its border lakes.
SOUTH, WEST, NORTH, EAST = 45.8, 5.9, 47.85, 10.55
AROUND_SITE_M = 2000
COLUMNS = ["osm_id", "kind", "name", "opening_hours", "position", "collected_on"]
NAME_TAGS = {"defibrillator": "defibrillator:location", "stop": "name"}

LatLon = tuple[float, float]


def in_box(lat: float, lon: float) -> bool:
    return SOUTH <= lat <= NORTH and WEST <= lon <= EAST


def read_sites(path: Path) -> list[LatLon]:
    """Positions of the sites inside the box, from a CSV file with the columns lat and lon."""
    try:
        with path.open(newline="", encoding="utf-8-sig") as file:
            sites = [(float(row["lat"]), float(row["lon"])) for row in csv.DictReader(file)]
    except (KeyError, ValueError) as error:
        raise SystemExit(f"{path}: expected the columns lat and lon, in degrees ({error!r})") from error
    inside = [site for site in sites if in_box(*site)]
    if not inside:
        raise SystemExit(f"{path}: no site in or near Switzerland")
    print(f"{len(inside)} sites, {len(sites) - len(inside)} ignored outside the box")
    return inside


def queries(sites: list[LatLon]) -> dict[str, str]:
    """One Overpass query per kind: the whole box when places are few, around the sites otherwise."""
    box = f"({SOUTH},{WEST},{NORTH},{EAST})"
    around = [f"(around:{AROUND_SITE_M},{lat},{lon})" for lat, lon in sites]
    filters = {
        "defibrillator": [f'nwr["emergency"="defibrillator"]{box};'],
        "toilets": [f'nwr["amenity"="toilets"]{box};'],
        "parking": [f'nwr["amenity"="parking"]{area};' for area in around],
        "stop": [
            f'node["highway"="bus_stop"]{area};nwr["railway"~"^(station|halt|tram_stop)$"]{area};' for area in around
        ],
    }
    return {
        kind: f"[out:json][timeout:{TIMEOUT_S}];({''.join(parts)});out center tags;" for kind, parts in filters.items()
    }


def fetch(kind: str, query: str) -> list[dict]:
    """The elements of a complete answer. Anything else stops the script: a partial file would hide places."""
    request = Request(API_URL, urlencode({"data": query}).encode(), {"User-Agent": USER_AGENT})
    try:
        with urlopen(request, timeout=TIMEOUT_S + 30) as response:
            answer = json.load(response)
    except (OSError, HTTPException, ValueError) as error:
        raise SystemExit(f"{kind}: stopped, no usable answer from OpenStreetMap ({error})") from error
    # Overpass reports a query cut short in a remark, with the elements found so far.
    if "remark" in answer or not answer.get("elements"):
        raise SystemExit(f"{kind}: stopped, empty or partial answer ({answer.get('remark', 'no element')})")
    return answer["elements"]


def to_row(kind: str, element: dict, collected_on: date) -> dict[str, str] | None:
    """The table's row for an OpenStreetMap object, or None when it is private, closed or outside the box."""
    tags = element["tags"]
    opening_hours = tags.get("opening_hours", "")
    if tags.get("access") in ("private", "no") or opening_hours in ("closed", "off") or tags.get("disused") == "yes":
        return None
    point = element.get("center", element)
    if not in_box(point["lat"], point["lon"]):
        return None
    return {
        "osm_id": f"{element['type']}/{element['id']}",
        "kind": kind,
        "name": tags.get(NAME_TAGS.get(kind, ""), ""),
        "opening_hours": opening_hours,
        "position": f"SRID=4326;POINT({point['lon']} {point['lat']})",
        "collected_on": collected_on.isoformat(),
    }


def collect(sites: list[LatLon], collected_on: date) -> list[dict[str, str]]:
    rows: dict[str, dict[str, str]] = {}
    for kind, query in queries(sites).items():
        found = [row for element in fetch(kind, query) if (row := to_row(kind, element, collected_on))]
        print(f"{kind}: {len(found)}", flush=True)
        for row in found:
            # An object with two kinds keeps the first: a defibrillator matters most.
            rows.setdefault(row["osm_id"], row)
    return list(rows.values())


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(description="Collect the useful places around the dive sites.")
    parser.add_argument("--sites", type=Path, required=True, help="CSV file of the sites, with the columns lat and lon")
    parser.add_argument("--out", type=Path, required=True, help="output folder")
    options = parser.parse_args(argv if argv is not None else sys.argv[1:])
    rows = collect(read_sites(options.sites), date.today())
    options.out.mkdir(parents=True, exist_ok=True)
    with (options.out / "places.csv").open("w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, COLUMNS)
        writer.writeheader()
        writer.writerows(rows)


if __name__ == "__main__":
    main()
