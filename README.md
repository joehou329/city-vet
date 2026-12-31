# City Vet Investigator

A game about tracing a dog flu outbreak. Play it here: https://joehou329.github.io/city-vet/

You are the vet in charge. Ask owners, test dogs, isolate the sick ones, and set the rules for the daycare, the park and the clinic. You have 14 days to break the chain of infection and work out which dog was first. The game is in English and Chinese, with an easy level that gives hints and a hard level without them.

The outbreak is a real agent-based simulation. Every dog is a [Mesa](https://mesa.readthedocs.io) agent, and Python runs inside your browser with [Pyodide](https://pyodide.org), so there is no server and nothing you do is sent anywhere. The first visit downloads about 14 MB.

This is a teaching simulation, not veterinary advice. The story is based on the 2021-22 canine influenza outbreak in Los Angeles County. `sim/game.py` marks which numbers come from published sources and which are assumptions.

## Files

- `sim/`: the simulation and the hints
- `index.html`, `text.js`, `art.js`: the page
- `engine.js`, `worker.js`: run the simulation in the browser
- `serve.py`: answers the page's requests
- `mesa.zip`: Mesa 3.5.5 without its examples and visualization parts

## Licenses of other software

- Mesa is under the Apache License 2.0. Its license and notice are in `licenses/`.
- Pyodide (MPL 2.0), NumPy, pandas and tqdm are downloaded from the jsDelivr CDN when the game starts. They are not stored here.
