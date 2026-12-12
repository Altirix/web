{ lib, stdenvNoCC, nodejs_22, pnpm_10, pnpmConfigHook, pagefind, src, version, pnpmDeps }:

# The site's static files: `astro build`, then the Pagefind search index. Pagefind comes from nixpkgs rather than
# the npm package, whose binary is a platform-specific optional dependency. passthru.configDir is the repository's
# config/ (Caddyfile and security-headers.caddy), which caddy.nix cuts the Caddy site from.
stdenvNoCC.mkDerivation {
  pname = "altirix-web";
  inherit version src pnpmDeps;

  nativeBuildInputs = [ nodejs_22 pnpm_10 pnpmConfigHook pagefind ];

  # Astro sends anonymous usage data unless told not to.
  env.ASTRO_TELEMETRY_DISABLED = "1";

  buildPhase = ''
    runHook preBuild
    pnpm run build:site
    pagefind --site dist
    runHook postBuild
  '';

  installPhase = ''
    runHook preInstall
    cp -r dist $out
    runHook postInstall
  '';

  passthru.configDir = "${src}/config";

  meta = {
    description = "Personal site: projects and blog, static files";
    homepage = "https://github.com/Altirix/web";
    platforms = lib.platforms.all;
  };
}
