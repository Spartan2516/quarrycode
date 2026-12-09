import unittest

from app.services.ingestion.chunker import chunk_file


class ChunkerTests(unittest.TestCase):
    def test_blank_source(self):
        self.assertEqual(chunk_file("empty.txt", None, "  \n"), [])

    def test_fallback_line_ranges(self):
        source = "\n".join(f"line {i}" for i in range(1, 206))
        chunks = chunk_file("sample.txt", None, source)
        self.assertEqual([(c.start_line, c.end_line) for c in chunks],
                         [(1, 100), (101, 200), (201, 205)])

    def test_deterministic_hash(self):
        first = chunk_file("sample.txt", None, "hello world")[0]
        second = chunk_file("other.txt", None, "hello world")[0]
        changed = chunk_file("sample.txt", None, "hello again")[0]
        self.assertEqual(first.content_hash, second.content_hash)
        self.assertNotEqual(first.content_hash, changed.content_hash)

    def test_python_function(self):
        chunks = chunk_file("example.py", "python", "def greet():\n    return 'hello'\n")
        self.assertTrue(chunks)
        self.assertIn("def greet", chunks[0].content)
        self.assertEqual(chunks[0].start_line, 1)


if __name__ == "__main__":
    unittest.main()
