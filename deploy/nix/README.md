# The site on NixOS

These files package the site and serve it with Caddy. They follow the layout of `balance/` in
[Altirix/nix-packages](https://github.com/Altirix/nix-packages) and belong there, in a directory
`altirix-web/`. They are kept here until they move.

| File            | What it is                                                              |
| --------------- | ----------------------------------------------------------------------- |
| `default.nix`   | The source (commit and hash), the pnpm deps hash, and how to bump them. |
| `pnpm-deps.nix` | The pnpm store, a fixed-output fetch of `pnpm-lock.yaml`.               |
| `web.nix`       | `altirix-web`: `astro build` plus the Pagefind index, as static files.  |
| `caddy.nix`     | The Caddy site, cut from this repository's `config/Caddyfile`.          |
| `module.nix`    | The NixOS module, `services.altirix-web`.                               |

## Move into nix-packages

1. Copy this directory to `altirix-web/` in nix-packages.
2. In `default.nix`, set `rev` to the commit to build and leave both hashes as `""`.
3. Add the package to `packages.nix`:

   ```nix
   inherit (callPackage ./altirix-web { }) altirix-web;
   ```

4. Export the module in `flake.nix`:

   ```nix
   nixosModules.altirix-web = import ./altirix-web/module.nix { inherit self; };
   ```

5. Build twice, copying each hash from the mismatch error into `default.nix`:

   ```bash
   nix build .#altirix-web
   ```

## Use it

```nix
{
  imports = [ nix-packages.nixosModules.altirix-web ];
  services.altirix-web = {
    enable = true;
    domain = "example.com";
    aliases = [ "www.example.com" ];
    openFirewall = true;
  };
}
```

| Option         | Default | Meaning                                                            |
| -------------- | ------- | ------------------------------------------------------------------ |
| `domain`       | none    | The host name Caddy serves and gets a certificate for.             |
| `aliases`      | `[ ]`   | Other host names, redirected permanently to `domain`.              |
| `https`        | `true`  | False: plain HTTP on port 80, behind a proxy that ends TLS.        |
| `openFirewall` | `false` | Opens TCP 80, and with `https` TCP 443 and UDP 443.                |
| `package`      | flake's | The static files. Must carry `passthru.configDir` (see `web.nix`). |
