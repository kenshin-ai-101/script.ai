"""Laper-Agent — FastAPI placeholder (Google ADK integration TBD)."""

from fastapi import FastAPI

app = FastAPI(title="Laper-Agent", version="0.1.0")


@app.get("/health")
def health() -> dict[str, bool | str]:
    return {"ok": True, "service": "laper-agent"}


@app.get("/")
def root() -> dict[str, str]:
    return {
        "message": "Laper-Agent stub — wire Google ADK + screenplay tools here.",
    }


def run() -> None:
    import uvicorn

    uvicorn.run("laper_agent.main:app", host="0.0.0.0", port=8090, reload=True)


if __name__ == "__main__":
    run()
