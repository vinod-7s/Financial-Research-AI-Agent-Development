import os
import sys
import tempfile
import unittest
from unittest.mock import patch
from urllib.parse import parse_qs, urlsplit

from fastapi.testclient import TestClient


_test_storage = tempfile.TemporaryDirectory(prefix="artha-auth-tests-")
os.environ["FINANCE_DB_PATH"] = os.path.join(_test_storage.name, "finance.db")
os.environ["PUBLIC_DEMO_MODE"] = "false"
os.environ["ALLOWED_ORIGINS"] = "http://localhost"
os.environ["AUTH_FRONTEND_URL"] = "http://localhost"
os.environ["AUTH_COOKIE_SECURE"] = "false"
os.environ["AUTH_COOKIE_SAMESITE"] = "lax"
os.environ["SMTP_HOST"] = "smtp.example.test"
os.environ["SMTP_PORT"] = "587"
os.environ["SMTP_USERNAME"] = ""
os.environ["SMTP_PASSWORD"] = ""
os.environ["SMTP_FROM"] = "no-reply@example.test"
sys.path.insert(0, os.path.dirname(__file__))

import main


class MockGeminiResponse:
    is_error = False

    @staticmethod
    def json():
        return {"candidates": [{"content": {"parts": [{"text": "A conversational answer"}]}}]}


class MockGeminiClient:
    def __init__(self):
        self.payload = None

    async def __aenter__(self):
        return self

    async def __aexit__(self, *_args):
        return None

    async def post(self, _url, *, json, **_kwargs):
        self.payload = json
        return MockGeminiResponse()


class AuthApiTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(main.app, base_url="http://localhost")
        self.origin = {"Origin": "http://localhost"}

    def create_verified_user(self, client, email):
        with patch("main._send_auth_email") as send_email:
            response = client.post(
                "/api/v1/auth/register",
                json={"email": email, "password": "Correct horse battery staple!"},
                headers=self.origin,
            )
            self.assertEqual(response.status_code, 200, response.text)
            link = send_email.call_args.args[2]
            token = parse_qs(urlsplit(link).query)["verify"][0]

        response = client.post(
            "/api/v1/auth/verify",
            json={"token": token},
            headers=self.origin,
        )
        self.assertEqual(response.status_code, 200, response.text)
        return client

    def test_account_sessions_isolate_watchlists_and_ignore_replit_headers(self):
        first = self.create_verified_user(
            TestClient(main.app, base_url="http://localhost"),
            "first-" + os.urandom(4).hex() + "@example.test",
        )
        second = self.create_verified_user(
            TestClient(main.app, base_url="http://localhost"),
            "second-" + os.urandom(4).hex() + "@example.test",
        )

        added = first.post(
            "/api/v1/watchlist/add",
            json={"symbol": "RELIANCE.NS", "exchange": "NSE"},
            headers=self.origin,
        )
        self.assertEqual(added.status_code, 200, added.text)
        self.assertEqual(second.get("/api/v1/watchlist").json()["watchlist"], [])
        self.assertEqual(len(first.get("/api/v1/watchlist").json()["watchlist"]), 1)

        anonymous = TestClient(main.app, base_url="http://localhost")
        response = anonymous.get(
            "/api/v1/portfolio",
            headers={"x-replit-user-id": "forged-user"},
        )
        self.assertEqual(response.status_code, 401)

    def test_cookie_authenticated_mutation_requires_allowed_origin(self):
        client = self.create_verified_user(
            self.client, "csrf-" + os.urandom(4).hex() + "@example.test"
        )
        response = client.post(
            "/api/v1/watchlist/add",
            json={"symbol": "TCS.NS", "exchange": "NSE"},
            headers={"Origin": "https://attacker.example"},
        )
        self.assertEqual(response.status_code, 403)

    def test_password_reset_revokes_sessions_and_allows_new_password(self):
        email = "reset-" + os.urandom(4).hex() + "@example.test"
        client = self.create_verified_user(
            TestClient(main.app, base_url="http://localhost"), email
        )

        with patch("main._send_auth_email") as send_email:
            response = client.post(
                "/api/v1/auth/password/forgot",
                json={"email": email},
                headers=self.origin,
            )
            self.assertEqual(response.status_code, 200, response.text)
            link = send_email.call_args.args[2]
            token = parse_qs(urlsplit(link).query)["reset"][0]

        response = client.post(
            "/api/v1/auth/password/reset",
            json={"token": token, "password": "Another secure password!"},
            headers=self.origin,
        )
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(client.get("/api/v1/auth/me").status_code, 401)

        login = TestClient(main.app, base_url="http://localhost")
        self.assertEqual(
            login.post(
                "/api/v1/auth/login",
                json={"email": email, "password": "Correct horse battery staple!"},
                headers=self.origin,
            ).status_code,
            401,
        )
        self.assertEqual(
            login.post(
                "/api/v1/auth/login",
                json={"email": email, "password": "Another secure password!"},
                headers=self.origin,
            ).status_code,
            200,
        )

    def test_broker_credentials_are_never_saved(self):
        client = self.create_verified_user(
            self.client, "broker-" + os.urandom(4).hex() + "@example.test"
        )
        response = client.post(
            "/api/v1/brokers/add",
            json={"broker": "Zerodha", "api_key": "do-not-store"},
            headers=self.origin,
        )
        self.assertEqual(response.status_code, 503)
        conn = main.get_db()
        try:
            count = conn.execute("SELECT COUNT(*) FROM brokers").fetchone()[0]
        finally:
            conn.close()
        self.assertEqual(count, 0)

    def test_unscoped_expenses_and_budgets_stay_blocked(self):
        response = self.client.get("/api/v1/expenses")
        self.assertEqual(response.status_code, 403)
        response = self.client.post(
            "/api/v1/budget/set",
            json={"category": "food", "monthly_limit": 1000},
        )
        self.assertEqual(response.status_code, 403)

    def test_chat_sends_recent_turns_to_gemini_in_provider_roles(self):
        mock_client = MockGeminiClient()
        with patch.dict(os.environ, {"GEMINI_API_KEY": "test-key"}), patch(
            "main.httpx.AsyncClient", return_value=mock_client
        ):
            response = self.client.post(
                "/api/v1/chat/query",
                json={
                    "message": "And what about the tax?",
                    "history": [
                        {"role": "user", "content": "Explain SIPs."},
                        {"role": "assistant", "content": "A SIP invests periodically."},
                    ],
                },
            )

        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(
            [(turn["role"], turn["parts"][0]["text"]) for turn in mock_client.payload["contents"]],
            [
                ("user", "Explain SIPs."),
                ("model", "A SIP invests periodically."),
                ("user", "And what about the tax?"),
            ],
        )

    def test_chat_rejects_unpaired_history(self):
        response = self.client.post(
            "/api/v1/chat/query",
            json={
                "message": "Continue",
                "history": [{"role": "user", "content": "Earlier question"}],
            },
        )
        self.assertEqual(response.status_code, 400)


if __name__ == "__main__":
    unittest.main()
