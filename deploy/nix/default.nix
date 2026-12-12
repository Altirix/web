{ callPackage, fetchFromGitHub, localSrc ? null }:

# altirix-web, the personal site (projects and blog): the static files of `pnpm build`, from one commit of
# Altirix/web. The NixOS module that serves them is module.nix; see README.md.
#
# To bump: set rev and the commit's date in version, set the source hash to "" and build
# (nix build .#altirix-web), then copy the hash from the mismatch error. The pnpm deps hash moves only when
# pnpm-lock.yaml does: if it moved, set it to "" too and build again for the new one. `localSrc` builds a local
# checkout or `git archive` export instead of the fetch.
let
  version = "0-unstable-2026-12-12";
  src =
    if localSrc != null then
      localSrc
    else
      fetchFromGitHub {
        owner = "Altirix";
        repo = "web";
        rev = "TODO"; # TODO: the commit to build
        hash = "";
      };
  pnpmDeps = callPackage ./pnpm-deps.nix {
    inherit src version;
    hash = "";
  };
in
{
  altirix-web = callPackage ./web.nix { inherit src version pnpmDeps; };
}
