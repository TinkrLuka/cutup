#!/bin/sh
# Compact test run: files in parallel (node default), only numbers and failures.
node --test --test-reporter=tap tests/*.test.ts 2>&1 | grep -E '^ *(ok|not ok|# [^S])|error:|location' | grep -vE '# (tests|suites|cancelled|skipped|todo|duration)' | cut -c1-210
