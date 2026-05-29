# Go-Back-N Sliding Window Protocol Simulator

This project contains two small simulators for the Go-Back-N ARQ protocol:

- `gbn_simulator.c`: a C console simulator.
- `frontend/`: an HTML, CSS, and JavaScript visualizer.

## Run the C Simulator

Compile with GCC:

```bash
gcc gbn_simulator.c -o gbn_simulator
```

Run:

```bash
./gbn_simulator
```

On Windows PowerShell, run the compiled executable with:

```powershell
.\gbn_simulator.exe
```

## Run the Frontend

Open `frontend/index.html` in a browser.

You can configure:

- Total frames
- Window size
- Timeout duration
- Lost data frames
- Lost acknowledgements

The animation shows the sender window, receiver progress, events, timeouts, and retransmissions.
