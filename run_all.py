"""Runs the complete reproduction: data check, both experiments, figures, verification."""
import os, subprocess, sys
BASE = os.path.dirname(os.path.abspath(__file__))
for cmd in (['check_data.py'], ['run_params.py', 'data/httpparams'], ['run_csic.py', 'data/csic'],
            ['figures.py'], ['verify_results.py']):
    print('\n>>>', ' '.join(cmd), flush=True)
    if subprocess.run([sys.executable, *cmd], cwd=BASE).returncode:
        sys.exit(f'Stopped: {cmd[0]} failed.')
print('\nFinished. Results are in results/, figures in fig/.')
