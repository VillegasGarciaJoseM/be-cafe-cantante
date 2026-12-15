"""Tests del guardián de roles (TDD: escritos antes que guard.py). Ejecutar: python3 -m unittest discover -s .claude/hooks"""
import json
import os
import subprocess
import sys
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import guard  # noqa: E402

ROOT = "/repo"


def w(role, path, tool="Write"):
    return guard.check(role, tool, {"file_path": path}, ROOT)


def sh(role, command):
    return guard.check(role, "Bash", {"command": command}, ROOT)


class DeveloperTests(unittest.TestCase):
    def test_no_puede_tocar_tests(self):
        for p in [
            "backend/test/unit/app.test.ts",
            "backend/test/fixtures/mini-dataset.json",
            "frontend/src/test/home.test.tsx",
            "frontend/src/api/client.test.ts",
            "scraper/test/artists.test.ts",
            "frontend/src/lib/x.spec.ts",
        ]:
            with self.subTest(p=p):
                self.assertIsNotNone(w("developer", p, "Edit"))

    def test_si_puede_codigo_y_docs(self):
        for p in ["backend/src/http/app.ts", "frontend/src/pages/Home.tsx", "CHANGELOG.md", "docs/ARCHITECTURE.md", "scraper/src/artists.ts"]:
            with self.subTest(p=p):
                self.assertIsNone(w("developer", p))

    def test_no_puede_tocar_historias_ni_fabrica(self):
        for p in ["docs/stories/US-001-x.md", ".claude/agents/developer.md", ".claude/hooks/guard.py", "scripts/gate.sh", "scripts/tests-lock.sh"]:
            with self.subTest(p=p):
                self.assertIsNotNone(w("developer", p))

    def test_rutas_absolutas_se_normalizan(self):
        self.assertIsNotNone(w("developer", "/repo/backend/test/unit/app.test.ts"))
        self.assertIsNone(w("developer", "/repo/backend/src/server.ts"))

    def test_bash_que_escribe_en_tests_se_bloquea(self):
        for c in [
            "sed -i '' 's/a/b/' backend/test/unit/app.test.ts",
            "echo x > frontend/src/test/home.test.tsx",
            "tee scraper/test/a.test.ts < /dev/null",
            "git checkout -- backend/test/unit/app.test.ts",
            "rm scraper/test/artists.test.ts",
        ]:
            with self.subTest(c=c):
                self.assertIsNotNone(sh("developer", c))

    def test_bash_normal_se_permite(self):
        for c in ["npm test", "scripts/gate.sh backend", "cat backend/test/unit/app.test.ts", "git diff --stat"]:
            with self.subTest(c=c):
                self.assertIsNone(sh("developer", c))


class QaTests(unittest.TestCase):
    def test_solo_escribe_en_tests(self):
        self.assertIsNone(w("qa-test-writer", "backend/test/unit/new.test.ts"))
        self.assertIsNone(w("qa-test-writer", "frontend/src/test/new.test.tsx"))
        self.assertIsNone(w("qa-test-writer", "frontend/src/lib/palo-shapes.test.ts"))
        self.assertIsNotNone(w("qa-test-writer", "backend/src/http/app.ts"))
        self.assertIsNotNone(w("qa-test-writer", "docs/stories/US-001-x.md"))
        self.assertIsNotNone(w("qa-test-writer", "CHANGELOG.md"))


class DocRoleTests(unittest.TestCase):
    def test_roles_de_documento_solo_historias(self):
        for role in ["product-owner", "architect", "designer"]:
            with self.subTest(role=role):
                self.assertIsNone(w(role, "docs/stories/US-001-x.md"))
                self.assertIsNotNone(w(role, "backend/src/app.ts"))
                self.assertIsNotNone(w(role, "backend/test/unit/a.test.ts"))
                self.assertIsNotNone(w(role, ".claude/agents/x.md"))

    def test_verificador_no_escribe_nada(self):
        self.assertIsNotNone(w("verifier", "docs/stories/US-001-x.md"))
        self.assertIsNotNone(w("verifier", "backend/src/app.ts", "Edit"))
        self.assertIsNone(sh("verifier", "docker compose ps"))


class MainSessionTests(unittest.TestCase):
    def test_sin_rol_no_restringe(self):
        self.assertIsNone(w(None, ".claude/agents/developer.md"))
        self.assertIsNone(w("", "backend/test/unit/a.test.ts"))

    def test_rol_desconocido_no_restringe(self):
        self.assertIsNone(w("Explore", "backend/test/unit/a.test.ts"))

    def test_herramientas_de_lectura_no_se_filtran(self):
        self.assertIsNone(guard.check("developer", "Read", {"file_path": "backend/test/unit/a.test.ts"}, ROOT))


class CliTests(unittest.TestCase):
    def run_cli(self, payload, *args, env=None):
        e = dict(os.environ, CLAUDE_PROJECT_DIR=ROOT, **(env or {}))
        return subprocess.run([sys.executable, os.path.join(HERE, "guard.py"), *args], input=json.dumps(payload), text=True, capture_output=True, env=e)

    def test_bloquea_con_codigo_2_y_motivo_en_stderr(self):
        r = self.run_cli({"tool_name": "Edit", "tool_input": {"file_path": "backend/test/unit/a.test.ts"}}, "developer")
        self.assertEqual(r.returncode, 2)
        self.assertIn("test", r.stderr.lower())

    def test_permite_con_codigo_0(self):
        r = self.run_cli({"tool_name": "Edit", "tool_input": {"file_path": "backend/src/a.ts"}}, "developer")
        self.assertEqual(r.returncode, 0)

    def test_rol_desde_agent_type_si_no_hay_argumento(self):
        r = self.run_cli({"tool_name": "Write", "agent_type": "developer", "tool_input": {"file_path": "scraper/test/a.test.ts"}})
        self.assertEqual(r.returncode, 2)

    def test_entrada_invalida_no_bloquea(self):
        r = subprocess.run([sys.executable, os.path.join(HERE, "guard.py")], input="no es json", text=True, capture_output=True)
        self.assertEqual(r.returncode, 0)


if __name__ == "__main__":
    unittest.main()
