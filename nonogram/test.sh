#!/bin/sh
cd "$(dirname "$0")"
exec /System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc logic.js puzzles.js test.js
