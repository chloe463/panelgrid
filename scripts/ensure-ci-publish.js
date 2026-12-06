// Run from prepublishOnly. Releases are published only by the "Publish to npm"
// GitHub Actions workflow when a version tag is pushed (see RELEASING.md).
// GitHub Actions always sets GITHUB_ACTIONS=true, so a local publish stops here.
if (!process.env.GITHUB_ACTIONS) {
  console.error("Do not publish locally. Push the release tag; GitHub Actions publishes it (see RELEASING.md).");
  process.exit(1);
}
