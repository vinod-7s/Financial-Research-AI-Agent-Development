import unittest

from auth_security import hash_password, new_token, token_digest, verify_password


class AuthSecurityTests(unittest.TestCase):
    def test_password_hash_is_salted_and_verified(self):
        first = hash_password("Correct horse battery staple!")
        second = hash_password("Correct horse battery staple!")

        self.assertNotEqual(first, second)
        self.assertTrue(verify_password("Correct horse battery staple!", first))
        self.assertFalse(verify_password("wrong password", first))

    def test_malformed_password_hash_is_rejected(self):
        self.assertFalse(verify_password("anything", "not-a-valid-hash"))

    def test_session_tokens_are_random_and_stored_as_digests(self):
        first = new_token()
        second = new_token()

        self.assertNotEqual(first, second)
        self.assertNotEqual(first, token_digest(first))
        self.assertEqual(token_digest(first), token_digest(first))


if __name__ == "__main__":
    unittest.main()
