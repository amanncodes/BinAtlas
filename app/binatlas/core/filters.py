
SYSTEM_DLLS = {
    "kernel32.dll",
    "user32.dll",
    "ntdll.dll",
    "gdi32.dll",
    "advapi32.dll",
    "ws2_32.dll",
    "winmm.dll",
    "ole32.dll",
    "oleaut32.dll",
    "msvcrt.dll"
}

WINDOWS_SUBSYSTEM_DLLS = {
    "textinputframework.dll",
    "windows.storage.dll",
    "coremessaging.dll",
    "msctf.dll",
    "wintypes.dll",
    "cryptbase.dll",
    "cryptnet.dll",
    "mmdevapi.dll",
    "riched20.dll",
    "usp10.dll",
}

WINDOWS_INTERNAL_RUNTIME = {
    "kernelbase.dll",
    "win32u.dll",       # syscall bridge
    "gdi32full.dll",
    "combase.dll",      # COM runtime
    "sechost.dll",      # security host
    "bcrypt.dll",       # crypto API
    "winmmbase.dll",    # winmm backend
    "shcore.dll",       # DPI / shell core
    "mswsock.dll",      # winsock extension
    "usp10.dll",        # unicode shaping
}

MODERN_WINDOWS_DLLS = {
    "ucrtbase.dll",
    "msvcp_win.dll",
    "msvcr100.dll",
    "vcruntime140.dll",
    "vcruntime140_1.dll",
    "api-ms-win-core.dll",
    "api-ms-win-core-libraryloader.dll",
    "api-ms-win-core-synch.dll",
    "api-ms-win-core-file.dll",
    "api-ms-win-core-heap.dll",
    "api-ms-win-core-handle.dll",
    "api-ms-win-core-processenvironment.dll",
    "api-ms-win-core-string.dll",
    "api-ms-win-core-errorhandling.dll",
    "api-ms-win-core-localization.dll",
}

# COMMON WINDOWS LIBRARIES
WINDOWS_COMMON_DLLS = {
    "shell32.dll",
    "shlwapi.dll",
    "comdlg32.dll",
    "comctl32.dll",
    "oleacc.dll",
    "oledlg.dll",
    "wininet.dll",
    "imm32.dll",
    "mpr.dll",
    "version.dll",
    "msimg32.dll",
    "msvfw32.dll",
    "avicap32.dll"
}

# C/C++ RUNTIME (CRT)
CRT_DLLS = {
    "msvcp60.dll",
    "msvcrt.dll",     # C runtime (printf, malloc)
    "crtdll.dll"
}

# DIRECTX / INPUT / RENDER
DIRECTX_DLLS = {
    "d3d8.dll",
    "d3d9.dll",
    "ddraw.dll",
    "dinput8.dll"
}

# LEGACY / COMPATIBILITY
LEGACY_DLLS = {
    "unicows.dll"
}

# SEMI-SYSTEM / INFRASTRUCTURE DLLS
EXTRA_NOISE = {
    "rpcrt4.dll",
    "wsock32.dll",
    "msacm32.dll",
    "mfc42.dll",
    "shfolder.dll"
}