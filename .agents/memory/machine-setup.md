# Historical Muse-specific machine setup

Scope: retained Muse-specific procedure, not an agent-agnostic startup contract or a claim about current host readiness. Revalidate commands and discovery paths using the installed tool before following it. Versioned shared skills and memory arrive through Git; native hooks and settings may be host-local or ignored, so inspect actual wiring instead of assuming they travel with the checkout. Authentication remains per host; never copy `auth.json`.

1. Pull the repo, then trust the workspace once (accept the first-run prompt, or `muse --trust-workspace`).
2. Enable the project skills for this machine's repo path:
   `muse skills enable nemosyne-runtime-review --scope project --workspace <repo-path> --trust-workspace`
   `muse skills enable vr-accessibility --scope project --workspace <repo-path> --trust-workspace`
   `muse skills enable github-hygiene --scope project --workspace <repo-path> --trust-workspace`
3. Verify: `muse skills list --source project --workspace <repo-path>` shows all three `on`, and one local run shows no hooks warnings.

Do not copy `~/.config/muse/settings.json` or `auth.json` from another machine. Re-entering model choice and login there is expected.
