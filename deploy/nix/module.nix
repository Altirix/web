# services.altirix-web: the personal site on NixOS, static files served by Caddy. Exported by flake.nix as
# nixosModules.altirix-web; `self` gives the default package, this flake's build. See README.md.
{ self }:
{ config, lib, pkgs, ... }:
let
  inherit (lib) mkEnableOption mkOption mkIf optional types literalExpression;

  cfg = config.services.altirix-web;
  system = pkgs.stdenv.hostPlatform.system;

  site = pkgs.callPackage ./caddy.nix { } {
    inherit (cfg.package) configDir;
    webRoot = cfg.package;
  };

  # Caddy's address for the site. A bare name gets a certificate and https, http:// is plain HTTP on port 80.
  siteAddress = if cfg.https then cfg.domain else "http://${cfg.domain}";
in
{
  options.services.altirix-web = {
    enable = mkEnableOption "the personal site (projects and blog)";

    package = mkOption {
      type = types.package;
      default =
        self.packages.${system}.altirix-web
          or (throw "services.altirix-web: nix-packages builds altirix-web for x86_64-linux only, not ${system}.");
      defaultText = literalExpression "nix-packages.packages.\${system}.altirix-web";
      description = "The site's static files. Must have passthru.configDir (web.nix).";
    };

    domain = mkOption {
      type = types.str;
      example = "example.com";
      description = "The public host name. Caddy serves it and, with `https`, gets its certificate.";
    };

    aliases = mkOption {
      type = types.listOf types.str;
      default = [ ];
      example = [ "www.example.com" ];
      description = "Other host names that redirect permanently to `domain`.";
    };

    https = mkOption {
      type = types.bool;
      default = true;
      description = ''
        Caddy gets a certificate for `domain` and serves https. False: plain HTTP on port 80, for a host behind
        another proxy that ends TLS, or for tests.
      '';
    };

    openFirewall = mkOption {
      type = types.bool;
      default = false;
      description = "Open Caddy's ports: TCP 80, and with `https` TCP 443 and UDP 443.";
    };
  };

  config = mkIf cfg.enable {
    services.caddy = {
      enable = true;
      virtualHosts = {
        ${siteAddress} = {
          # config/Caddyfile discards the access log (no visitor IPs in files); the site body carries that block.
          logFormat = null;
          extraConfig = "import ${site}";
        };
      }
      // lib.genAttrs (map (a: if cfg.https then a else "http://${a}") cfg.aliases) (_: {
        logFormat = null;
        extraConfig = ''
          redir ${if cfg.https then "https" else "http"}://${cfg.domain}{uri} permanent
        '';
      });
    };

    networking.firewall = mkIf cfg.openFirewall {
      allowedTCPPorts = [ 80 ] ++ optional cfg.https 443;
      allowedUDPPorts = optional cfg.https 443;
    };
  };
}
