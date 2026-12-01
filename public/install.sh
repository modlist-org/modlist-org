#!/bin/sh
# Installs the modlist CLI on Linux and macOS.
#
#   sh -c "$(curl -sS https://modlist.org/install.sh)"
#
# MODLIST_VERSION      version to install, such as 0.1.0 (default: the latest)
# MODLIST_INSTALL_DIR  directory to install in (default: ~/.local/bin)
#
# modlist.org serves the copy in modlist-org's public/; change both.

set -eu

REPO_URL="https://github.com/modlist-org/modlist-org-cli"

fail() {
    printf 'error: %s\n' "$1" >&2
    exit 1
}

has() {
    command -v "$1" >/dev/null 2>&1
}

download() {
    if has curl; then
        curl -fsSL --proto '=https,http' --retry 2 -o "$2" "$1"
    elif has wget; then
        wget -qO "$2" "$1"
    else
        fail "curl or wget is needed."
    fi
}

sha256() {
    if has sha256sum; then
        sha256sum "$1" | cut -d ' ' -f 1
    elif has shasum; then
        shasum -a 256 "$1" | cut -d ' ' -f 1
    else
        fail "sha256sum or shasum is needed to check the download."
    fi
}

target() {
    case "$(uname -m)" in
        x86_64 | amd64) arch=x86_64 ;;
        arm64 | aarch64) arch=aarch64 ;;
        *) fail "There is no build for $(uname -m)." ;;
    esac
    case "$(uname -s)" in
        Linux) echo "$arch-unknown-linux-musl" ;;
        Darwin)
            # An x86_64 shell under Rosetta still runs on Apple silicon
            if [ "$(sysctl -n hw.optional.arm64 2>/dev/null || echo 0)" = 1 ]; then arch=aarch64; fi
            echo "$arch-apple-darwin"
            ;;
        *) fail "There is no build for $(uname -s). On Windows, use install.ps1." ;;
    esac
}

# Everything runs from here, so a script cut short by the network does nothing
main() {
    if [ -z "${HOME:-}" ]; then fail "HOME is not set."; fi
    dir="${MODLIST_INSTALL_DIR:-$HOME/.local/bin}"
    version="${MODLIST_VERSION:-}"
    if [ -n "${MODLIST_DOWNLOAD_URL:-}" ]; then
        base="$MODLIST_DOWNLOAD_URL"
    elif [ -n "$version" ]; then
        base="$REPO_URL/releases/download/v${version#v}"
    else
        base="$REPO_URL/releases/latest/download"
    fi
    target="$(target)"
    archive="modlist-$target.tar.gz"

    mkdir -p "$dir" || fail "Cannot create $dir."
    # Inside the destination: /tmp may be another file system, or mounted noexec
    work="$(mktemp -d "$dir/.modlist-install.XXXXXX")" || fail "Cannot write in $dir."
    trap 'rm -rf "$work"' EXIT
    trap 'exit 130' INT
    trap 'exit 143' TERM

    echo "Downloading modlist${version:+ ${version#v}} for $target..."
    download "$base/$archive" "$work/$archive" || fail "Cannot download $base/$archive"
    download "$base/SHA256SUMS" "$work/SHA256SUMS" || fail "Cannot download $base/SHA256SUMS"

    expected="$(awk -v name="$archive" '$2 == name { print $1 }' "$work/SHA256SUMS")"
    if [ -z "$expected" ]; then fail "SHA256SUMS does not list $archive."; fi
    actual="$(sha256 "$work/$archive")"
    if [ "$expected" != "$actual" ]; then fail "The download is damaged (checksum mismatch)."; fi

    tar -xzf "$work/$archive" -C "$work" modlist || fail "Cannot unpack $archive."
    chmod 755 "$work/modlist"
    installed="$("$work/modlist" --version)" || fail "The downloaded modlist does not run on this system."
    mv -f "$work/modlist" "$dir/modlist" || fail "Cannot write $dir/modlist."

    echo "Installed $installed to $dir/modlist"
    case ":$PATH:" in
        *":$dir:"*) echo "Run: modlist --help" ;;
        *)
            echo
            echo "$dir is not in your PATH. Add this to your shell's profile:"
            echo "  export PATH=\"$dir:\$PATH\""
            ;;
    esac
}

main
