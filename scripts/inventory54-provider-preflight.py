"""Read configuration presence only. Never sends, writes settings, or proves provider PASS."""
import json
import os
from pathlib import Path
settings_path = Path(os.environ.get("APPDATA", "")) / "Microsoft/UserSecrets/BrewForge.Api.Local/secrets.json"
settings = json.loads(settings_path.read_text(encoding="utf-8-sig")) if settings_path.is_file() else {}
flat = {}
def flatten(value, prefix=""):
    for key, item in value.items():
        name = prefix + key
        if isinstance(item, dict):
            flatten(item, name + ":")
        else:
            flat[name.lower()] = item
flatten(settings)
def present(name):
    return bool(os.environ.get(name.replace(":", "__"), flat.get(name.lower(), "")))
email = ["Email:Host", "Email:From", "BREWFORGE_EMAIL_TEST_INBOX"]
ai = ["Llm:ApiKey", "Llm:Model"]
result = {
    "N02": {"requiredPresence": {key: present(key) for key in email}, "pickupDirectoryMustBeEmpty": not present("Email:PickupDirectory"), "limit": 2},
    "N04": {"requiredPresence": {key: present(key) for key in ai}, "baseUrl": "Configured Llm:BaseUrl or application's default OpenAI-compatible root", "limit": 3},
    "providerRequests": 0,
    "proof": "Preflight only; Testing host still uses fake email/model. Explicitly wire real adapters in verified isolated host, then execute actual UI flow and provider/inbox assertions before changing acceptance status.",
}
print(json.dumps(result, indent=2))
