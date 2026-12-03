from motkarta.stockholm_boundary import (
    contains_boundary_token,
    is_stockholm_municipality_place,
    normalized_boundary_text,
    passes_map_publication_gate,
    point_in_stockholm_polygon,
)


def test_stockholm_boundary_accepts_city_districts_and_coordinates():
    assert is_stockholm_municipality_place(area="Södermalm")
    assert is_stockholm_municipality_place(area="Kista")
    assert is_stockholm_municipality_place(59.3175, 18.0598)


def test_stockholm_boundary_rejects_outside_city_tokens_even_with_default_stockholm_text():
    assert not is_stockholm_municipality_place(
        area="Stockholm",
        address="Stockholm, Stockholm",
        source_url="https://tasstipset.se/plats/ahlens-umea",
    )
    assert not is_stockholm_municipality_place(
        area="Stockholm",
        address="Haga Kyrkogata 14",
        source_url="https://tasstipset.se/plats/bord-27-goteborg",
    )
    assert not is_stockholm_municipality_place(59.36, 18.0, area="Solna")


def test_stockholm_boundary_does_not_reject_street_name_substrings():
    text = normalized_boundary_text("Danderydsgatan 27, Stockholm")
    assert not contains_boundary_token(text, "danderyd")
    assert is_stockholm_municipality_place(address="Danderydsgatan 27, Stockholm")


def test_stockholm_polygon_and_map_publication_gate():
    # Inner Stockholm passes without curated tags
    assert point_in_stockholm_polygon(59.3175, 18.0598)
    assert passes_map_publication_gate(
        {
            "name": "Södermalm Bistro",
            "latitude": 59.3175,
            "longitude": 18.0598,
            "area": "Södermalm",
            "sourceFacts": [],
            "cuisine": "",
        }
    )

    # Energikällan (Älta/Tyresö) is outside the polygon and uncurated -> blocked even with "Stockholm" text
    assert not point_in_stockholm_polygon(59.2369, 18.1922)
    assert not is_stockholm_municipality_place(59.2369, 18.1922, area="Söderort", address="Söderort, Stockholm")
    assert not passes_map_publication_gate(
        {
            "name": "Energikällan",
            "latitude": 59.2369,
            "longitude": 18.1922,
            "area": "Söderort",
            "address": "Söderort, Stockholm",
            "sourceFacts": [],
            "cuisine": "",
        }
    )

    # Exurban venues > 17.5 km (Åkersberga / Österskär) are blocked even with curated Visit Stockholm tags
    assert not passes_map_publication_gate(
        {
            "name": "Glassverkstan",
            "latitude": 59.479,
            "longitude": 18.299,
            "area": "Åkersberga",
            "tags": ["Visit Stockholm"],
        }
    )
    assert not passes_map_publication_gate(
        {
            "name": "Solbrännan Restaurant & Café",
            "latitude": 59.455,
            "longitude": 18.308,
            "area": "Österskär",
            "tags": ["Visit Stockholm"],
        }
    )

    # Curated close-in metro gems (Lidingö, Nacka Strand) pass
    assert passes_map_publication_gate(
        {
            "name": "450 Gradi",
            "latitude": 59.3652,
            "longitude": 18.1225,
            "area": "Lidingö",
            "tags": ["White Guide"],
        }
    )
    assert passes_map_publication_gate(
        {
            "name": "Funky Chicken Food Truck",
            "latitude": 59.317,
            "longitude": 18.165,
            "area": "Nacka Strand",
            "tags": ["Burgerdudes"],
        }
    )

    # Outer Stockholms stad (>9 km, e.g. Kista/Farsta): bare OSM node blocked, structured/curated allowed
    assert not passes_map_publication_gate(
        {
            "name": "Bare Outer Node",
            "latitude": 59.403,
            "longitude": 17.944,
            "area": "Kista",
            "sourceFacts": [],
            "cuisine": "",
        }
    )
    assert passes_map_publication_gate(
        {
            "name": "Structured Outer Place",
            "latitude": 59.403,
            "longitude": 17.944,
            "area": "Kista",
            "sourceFacts": [{"source": "OpenStreetMap"}],
            "cuisine": "Swedish",
        }
    )
