"""Check the first pain topic to Functional Atlas crosswalk with the standard library."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def read(name):
    return json.loads((ROOT / "data" / (name + ".json")).read_bytes())


def bilingual(value):
    assert set(value) == {"hr", "en"}
    assert all(isinstance(s, str) and s.strip() and '?' not in s and '\ufffd' not in s for s in value.values())


def validate(mapping, pain, atlas):
    topics = {item["id"]: item for item in pain["topics"]}
    assert len(topics) == len(pain["topics"])
    graph = atlas["structures"]
    assert mapping["schemaVersion"] == "1.0"
    assert not mapping["sources"].keys() & pain["sources"].keys()
    expected = {
        ("achilles-midportion", "achilles"): ("achilles", "midportion"),
        ("insertional-achilles", "achilles"): ("insertionTrial", "calcaneal-insertion"),
        ("ankle-sprain", "atfl"): ("ankle", "possible-involvement"),
        ("ankle-sprain", "cfl"): ("ankle", "possible-involvement"),
    }
    for row in mapping["relationships"]:
        topic = row["topicId"]
        source = row["conditionSource"]
        assert source in topics[topic]["sources"] and pain["sources"][source]["url"].startswith("https://")
        right, left = row["structureIds"]
        assert expected.pop((topic, right)) == (source, row["scope"])
        for key, peer, side in [(right, left, "right"), (left, right, "left")]:
            profile = graph[key]
            assert profile["id"] == key and profile["side"] == side
            assert profile["counterpart"]["id"] == peer
            assert profile["type"] == ("ligament" if topic == "ankle-sprain" else "tendon")
            assert all(ref in atlas["sources"] for ref in profile["sources"])
            assert all(profile["name"][lang] for lang in ("hr", "en"))
        ref = row["associationSource"]
        if topic == "ankle-sprain":
            assert mapping["sources"][ref][1] == "https://pmc.ncbi.nlm.nih.gov/articles/PMC164372/"
        else:
            assert ref == source
        bilingual(row["functionMayChange"])
        if topic == "achilles-midportion":
            assert row["mechanism"] is None
        else:
            bilingual(row["mechanism"])
    assert not expected
    gaps = {"forefoot-pain", "plantar-heel"}
    for item in mapping["pending"]:
        assert set(item) == {"topicId", "reason"} and item["topicId"] in topics
        gaps.remove(item["topicId"])
        bilingual(item["reason"])
    assert not gaps


if __name__ == "__main__":
    validate(read("pain-atlas"), read("pain"), read("functional-atlas"))
    print("4 relationships, 6 sided IDs, 2 pending topics, sources and HR/EN passed")
