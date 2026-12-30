import csv
import json
from datetime import date
from io import BytesIO
from pathlib import Path
from urllib.parse import parse_qs

import places
import pytest
from places import main, queries, read_sites, to_row

TODAY = date(2026, 12, 28)
DEFIBRILLATOR = {
    "type": "node", "id": 1, "lat": 46.9524, "lon": 6.8738,
    "tags": {
        "emergency": "defibrillator", "name": "Commune de Boudry", "opening_hours": "24/7",
        "defibrillator:location": "Réception de l'hôtel, à gauche",
    },
}
PARKING = {
    "type": "way", "id": 1, "center": {"lat": 46.95, "lon": 6.87}, "tags": {"amenity": "parking", "name": "Plage"},
}
TOILETS = {"type": "node", "id": 2, "lat": 46.95, "lon": 6.87, "tags": {"amenity": "toilets"}}
STOP = {"type": "node", "id": 3, "lat": 46.95, "lon": 6.87, "tags": {"highway": "bus_stop", "name": "Boudry, Plage"}}


def with_tags(element: dict, **tags: str) -> dict:
    return {**element, "tags": {**element["tags"], **tags}}


def write_sites(folder: Path, text: str = "id,lat,lon\nboudry,46.9524,6.8738\n") -> Path:
    path = folder / "sites.csv"
    path.write_text(text)
    return path


def run(folder: Path, monkeypatch: pytest.MonkeyPatch, answers: list[bytes]) -> list[str]:
    """Run the command with one saved answer per request, and return the queries it sent."""
    sent = []

    def answer(request, timeout):
        sent.append(parse_qs(request.data.decode())["data"][0])
        return BytesIO(answers[len(sent) - 1])

    monkeypatch.setattr(places, "urlopen", answer)
    main(["--sites", str(write_sites(folder)), "--out", str(folder / "out")])
    return sent


def answers_with(*element_lists: list[dict]) -> list[bytes]:
    return [json.dumps({"elements": elements}).encode() for elements in element_lists]


def test_to_row_writes_longitude_before_latitude() -> None:
    assert to_row("defibrillator", DEFIBRILLATOR, TODAY) == {
        "osm_id": "node/1",
        "kind": "defibrillator",
        "name": "Réception de l'hôtel, à gauche",
        "opening_hours": "24/7",
        "position": "SRID=4326;POINT(6.8738 46.9524)",
        "collected_on": "2026-12-28",
    }


def test_to_row_takes_the_centre_of_an_area() -> None:
    assert to_row("parking", PARKING, TODAY)["position"] == "SRID=4326;POINT(6.87 46.95)"


def test_only_a_defibrillator_and_a_stop_have_a_name() -> None:
    unlocated = {**DEFIBRILLATOR, "tags": {"name": "Commune de Boudry"}}

    assert to_row("defibrillator", unlocated, TODAY)["name"] == ""
    assert to_row("stop", STOP, TODAY)["name"] == "Boudry, Plage"
    assert to_row("parking", PARKING, TODAY)["name"] == ""


@pytest.mark.parametrize(
    "tags", [{"access": "private"}, {"access": "no"}, {"opening_hours": "closed"}, {"opening_hours": "off"}, {"disused": "yes"}]
)
def test_private_and_closed_places_are_left_out(tags: dict[str, str]) -> None:
    assert to_row("toilets", with_tags(TOILETS, **tags), TODAY) is None


def test_a_place_for_customers_is_kept() -> None:
    assert to_row("toilets", with_tags(TOILETS, access="customers"), TODAY) is not None


def test_a_place_outside_the_box_is_left_out() -> None:
    assert to_row("toilets", {**TOILETS, "lat": 45.7}, TODAY) is None


def test_queries_search_the_box_or_around_each_site_with_latitude_first() -> None:
    by_kind = queries([(46.9524, 6.8738), (47.2, 8.7)])

    assert list(by_kind) == ["defibrillator", "toilets", "parking", "stop"]
    assert "(45.8,5.9,47.85,10.55)" in by_kind["defibrillator"]
    assert "(45.8,5.9,47.85,10.55)" in by_kind["toilets"]
    for kind in ("parking", "stop"):
        assert "(around:2000,46.9524,6.8738)" in by_kind[kind]
        assert "(around:2000,47.2,8.7)" in by_kind[kind]


def test_read_sites_ignores_sites_outside_the_box(tmp_path: Path) -> None:
    path = write_sites(tmp_path, "id,lat,lon\nboudry,46.9524,6.8738\nmarseille,43.2,5.3\n")

    assert read_sites(path) == [(46.9524, 6.8738)]


@pytest.mark.parametrize("text", ["id,lat,lon\nswapped,6.8738,46.9524\n", "id,lat,lon\n", "id,entry\na,b\n"])
def test_read_sites_stops_on_a_file_without_usable_site(tmp_path: Path, text: str) -> None:
    with pytest.raises(SystemExit, match="sites.csv"):
        read_sites(write_sites(tmp_path, text))


def test_main_writes_one_row_per_object(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    # The same object can carry two kinds, and the table refuses its identifier twice.
    both = with_tags(DEFIBRILLATOR, amenity="toilets")

    sent = run(tmp_path, monkeypatch, answers_with([both], [both, TOILETS], [PARKING], [STOP]))

    with (tmp_path / "out" / "places.csv").open(newline="") as file:
        rows = list(csv.DictReader(file))
    assert len(sent) == 4
    assert [(row["osm_id"], row["kind"]) for row in rows] == [
        ("node/1", "defibrillator"), ("node/2", "toilets"), ("way/1", "parking"), ("node/3", "stop"),
    ]
    assert rows[0]["name"] == "Réception de l'hôtel, à gauche"


@pytest.mark.parametrize(
    "last_answer",
    [
        b'{"elements": []}',
        json.dumps({"elements": [STOP], "remark": "runtime error: Query timed out"}).encode(),
        b'{"elements": [',
        b"<html>The server is probably too busy</html>",
    ],
)
def test_main_keeps_the_previous_file_when_an_answer_is_empty_or_partial(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, last_answer: bytes
) -> None:
    previous = tmp_path / "out" / "places.csv"
    previous.parent.mkdir()
    previous.write_text("previous")

    with pytest.raises(SystemExit, match="stop"):
        run(tmp_path, monkeypatch, [*answers_with([DEFIBRILLATOR], [TOILETS], [PARKING]), last_answer])
    assert previous.read_text() == "previous"


def test_main_stops_when_the_server_refuses(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    def refuse(request, timeout):
        raise OSError("HTTP Error 429: Too Many Requests")

    monkeypatch.setattr(places, "urlopen", refuse)
    with pytest.raises(SystemExit, match="429"):
        main(["--sites", str(write_sites(tmp_path)), "--out", str(tmp_path / "out")])
    assert not (tmp_path / "out").exists()
