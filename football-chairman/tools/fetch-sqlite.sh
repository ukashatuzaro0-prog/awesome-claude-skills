#!/usr/bin/env bash
# Installs the SQLite native libraries the game uses into Assets/Plugins.
# Source: the SQLitePCLRaw packages on nuget.org. Needs bash, curl and unzip.
set -euo pipefail

version=2.1.14
root="$(cd "$(dirname "$0")/.." && pwd)"
plugins="$root/Assets/Plugins"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

fetch() { # package, output folder
    curl -fsSL -o "$work/$2.zip" "https://api.nuget.org/v3-flatcontainer/$1/$version/$1.$version.nupkg"
    unzip -q "$work/$2.zip" -d "$work/$2"
}
fetch sqlitepclraw.lib.e_sqlite3 desktop
fetch sqlitepclraw.lib.e_sqlite3.android android
fetch sqlitepclraw.lib.e_sqlite3.ios ios

install_file() { mkdir -p "$(dirname "$2")"; cp "$1" "$2"; echo "  ${2#"$root"/}"; }
echo "Installed SQLitePCLRaw $version:"
# Only the editor library for this computer, so Unity never sees two with the same name.
case "$(uname -s)-$(uname -m)" in
    Darwin-arm64)  install_file "$work/desktop/runtimes/osx-arm64/native/libe_sqlite3.dylib" "$plugins/Editor/libe_sqlite3.dylib" ;;
    Darwin-*)      install_file "$work/desktop/runtimes/osx-x64/native/libe_sqlite3.dylib" "$plugins/Editor/libe_sqlite3.dylib" ;;
    Linux-*)       install_file "$work/desktop/runtimes/linux-x64/native/libe_sqlite3.so" "$plugins/Editor/libe_sqlite3.so" ;;
    *)             install_file "$work/desktop/runtimes/win-x64/native/e_sqlite3.dll" "$plugins/Editor/e_sqlite3.dll" ;;
esac
# Unity needs to know each Android library's processor type; "Football Chairman > Set Up Project" records it.
mkdir "$work/so"
unzip -q "$(find "$work/android" -name '*.aar' | sort | tail -1)" -d "$work/so"
for abi in arm64-v8a armeabi-v7a; do
    install_file "$work/so/jni/$abi/libe_sqlite3.so" "$plugins/Android/libs/$abi/libe_sqlite3.so"
done
install_file "$work/ios/static/device/e_sqlite3.a" "$plugins/iOS/libe_sqlite3.a"
