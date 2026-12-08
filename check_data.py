"""Checks that the dataset files are the ones used in the paper.
Line endings are normalized first, because the public mirrors differ only in CRLF/LF."""
import hashlib, os, sys
BASE = os.path.dirname(os.path.abspath(__file__))
EXPECTED = {
    'csic/normalTrafficTraining.txt':
        'd51de812d9201ef2b173b6ae3e3e740c309047ac85545c06c51d6fb1ddbc1e63',
    'csic/normalTrafficTest.txt':
        'f05dfc312d5d14fd1ed8371de27a9e4deab3dc09265f5d7f9df2643df8385089',
    'csic/anomalousTrafficTest.txt':
        '12fa4f0d496ceb859bb2652abf7f0f0ed8c59e1d9ce501b8a9a0ef38a625c046',
    'httpparams/payload_train.csv':
        '3934fbf1009e71a16a35c41fcab92be462149c5c472e84b632e42f98cc6e9c93',
    'httpparams/payload_test.csv':
        '4ee958ccef620a9e134a67dc1e4763ca940ef0b6da5a1fe3955c8d91497244c0',
    'httpparams/payload_full.csv':
        '6d672d757d0c7106b134386a7b4e401f6b2f257b26695c61df1c560a57a000c6',
}
bad = 0
for name, want in EXPECTED.items():
    path = os.path.join(BASE, 'data', *name.split('/'))
    if not os.path.exists(path):
        print('MISSING  ', name); bad += 1; continue
    with open(path, 'rb') as fh:
        got = hashlib.sha256(fh.read().replace(b'\r\n', b'\n')).hexdigest()
    print('OK       ' if got == want else 'DIFFERENT', name); bad += got != want
print('All dataset files match.' if not bad else f'{bad} problem(s): see MANUAL, step 3.')
sys.exit(bool(bad))
