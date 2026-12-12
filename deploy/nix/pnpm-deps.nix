{ fetchPnpmDeps, pnpm_10, src, version, hash }:

# The pnpm store for the site: a fixed-output fetch of every package in pnpm-lock.yaml. The hash is in default.nix
# and moves with pnpm-lock.yaml.
fetchPnpmDeps {
  pname = "altirix-web";
  inherit src version hash;
  pnpm = pnpm_10;
  fetcherVersion = 5;
}
