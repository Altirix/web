# The Caddy site for altirix-web, cut from the site's own config/Caddyfile and config/security-headers.caddy, so the
# NixOS host serves the same headers, CSP and cache rules as the repository describes. Only the placeholders change:
# the path of the header file and the web root. The build fails when one of them is no longer in config/Caddyfile, so
# a change there can't silently drift from what the module serves.
#
# The result is the body of the site block (no address line), for
# services.caddy.virtualHosts.<domain>.extraConfig = "import <file>".
{ runCommand }:
{
  # Directory holding Caddyfile and security-headers.caddy (altirix-web's passthru.configDir).
  configDir,
  # The site's static files.
  webRoot,
}:
runCommand "altirix-web-site.caddy" { inherit configDir webRoot; } ''
  caddyfile=$configDir/Caddyfile
  headers=$configDir/security-headers.caddy
  for marker in '{$SITE_ADDRESS:localhost} {' 'import security-headers.caddy' '{$WEB_ROOT:/srv/web}'; do
    if ! grep -qF -- "$marker" "$caddyfile"; then
      echo "config/Caddyfile no longer has '$marker': update caddy.nix" >&2
      exit 1
    fi
  done
  test -s "$headers"

  # The body of the site block: from the line after the address to the closing brace in column 0.
  awk '
    $0 == "{$SITE_ADDRESS:localhost} {" { inside = 1; next }
    inside && $0 == "}" { exit }
    inside { print }
  ' "$caddyfile" > body
  grep -q 'file_server' body

  {
    echo "# Generated from config/Caddyfile of Altirix/web by caddy.nix."
    sed \
      -e "s|import security-headers.caddy|import $headers|" \
      -e "s|{\$WEB_ROOT:/srv/web}|$webRoot|" \
      body
  } > $out
  if grep -q '{\$' $out; then
    echo "an environment placeholder is left in the site block:" >&2
    grep -n '{\$' $out >&2
    exit 1
  fi
''
