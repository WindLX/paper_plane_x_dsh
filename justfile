set shell := ["bash", "-eu", "-o", "pipefail", "-c"]

default:
    @just --list

setup:
    pnpm install

build:
    pnpm build

test *args:
    pnpm test {{args}}

pre-commit:
    just test
    just build
