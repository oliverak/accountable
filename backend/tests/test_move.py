from fastapi.testclient import TestClient

from helpers import column, deal, move, ok, org


def names(board: dict, stage: str) -> list[str]:
    return [d["name"] for d in column(board, stage)]


def positions(board: dict, stage: str) -> list[int]:
    return [d["position"] for d in column(board, stage)]


def setup(client: TestClient) -> dict[str, int]:
    a = org(client)
    ids = {}
    for name in ["A", "B", "C", "D"]:
        ids[name] = deal(client, a["id"], name, stage="new")["id"]
    for name in ["P", "Q"]:
        ids[name] = deal(client, a["id"], name, stage="proposal")["id"]
    return ids


def test_within_column_down(client: TestClient) -> None:
    ids = setup(client)
    board = move(client, ids["A"], "new", 2)
    assert names(board, "new") == ["B", "C", "A", "D"]
    assert positions(board, "new") == [0, 1, 2, 3]


def test_within_column_up(client: TestClient) -> None:
    ids = setup(client)
    board = move(client, ids["D"], "new", 1)
    assert names(board, "new") == ["A", "D", "B", "C"]


def test_to_top_and_end(client: TestClient) -> None:
    ids = setup(client)
    assert names(move(client, ids["C"], "new", 0), "new") == ["C", "A", "B", "D"]
    assert names(move(client, ids["C"], "new", 3), "new") == ["A", "B", "D", "C"]
    assert names(move(client, ids["A"], "new", 99), "new") == ["B", "D", "C", "A"]


def test_across_columns(client: TestClient) -> None:
    ids = setup(client)
    board = move(client, ids["B"], "proposal", 1)
    assert names(board, "new") == ["A", "C", "D"]
    assert names(board, "proposal") == ["P", "B", "Q"]
    assert positions(board, "new") == [0, 1, 2]
    assert positions(board, "proposal") == [0, 1, 2]


def test_across_to_top_and_end(client: TestClient) -> None:
    ids = setup(client)
    assert names(move(client, ids["A"], "proposal", 0), "proposal") == ["A", "P", "Q"]
    assert names(move(client, ids["D"], "proposal", 3), "proposal") == [
        "A",
        "P",
        "Q",
        "D",
    ]


def test_into_empty_column(client: TestClient) -> None:
    ids = setup(client)
    board = move(client, ids["A"], "negotiation", 0)
    assert names(board, "negotiation") == ["A"]
    assert positions(board, "negotiation") == [0]


def test_result_survives_a_new_request(client: TestClient) -> None:
    ids = setup(client)
    move(client, ids["D"], "proposal", 1)
    move(client, ids["A"], "new", 2)
    board = ok(client.get("/api/pipeline"))
    assert names(board, "new") == ["B", "C", "A"]
    assert names(board, "proposal") == ["P", "D", "Q"]


def test_stage_change_by_patch_goes_to_end_of_new_column(client: TestClient) -> None:
    ids = setup(client)
    ok(client.patch(f"/api/deals/{ids['A']}", json={"stage": "proposal"}))
    board = ok(client.get("/api/pipeline"))
    assert names(board, "proposal") == ["P", "Q", "A"]
    assert positions(board, "new") == [0, 1, 2]


def test_board_totals(client: TestClient) -> None:
    a = org(client)
    deal(client, a["id"], "N", stage="new", value=1000, close_date="2026-12-01")
    deal(client, a["id"], "P", stage="proposal", value=2000.10)
    deal(client, a["id"], "W", stage="won", value=5000)
    board = ok(client.get("/api/pipeline"))
    new_col = next(c for c in board["columns"] if c["stage"] == "new")
    won_col = next(c for c in board["columns"] if c["stage"] == "won")
    assert [c["stage"] for c in board["columns"]] == [
        "new",
        "qualified",
        "proposal",
        "negotiation",
        "won",
        "lost",
    ]
    assert (
        new_col["count"] == 1
        and new_col["total_value"] == 1000
        and new_col["expected_revenue"] == 100
    )
    assert won_col["total_value"] == 5000 and won_col["expected_revenue"] == 0
    assert board["open_count"] == 2
    assert board["open_value"] == 3000.10
    assert board["open_expected_revenue"] == 1100.05
    assert board["late_count"] == 1


def test_move_validation(client: TestClient) -> None:
    ids = setup(client)
    assert (
        client.post(
            f"/api/deals/{ids['A']}/move", json={"stage": "x", "index": 0}
        ).status_code
        == 422
    )
    assert (
        client.post(
            f"/api/deals/{ids['A']}/move", json={"stage": "new", "index": -1}
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/deals/999/move", json={"stage": "new", "index": 0}
        ).status_code
        == 404
    )
