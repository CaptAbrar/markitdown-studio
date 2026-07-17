import json
import os
import sys
import time
from markitdown import MarkItDown

def main():
    if len(sys.argv) != 2: raise ValueError('Expected one local file path')
    file_path = os.path.abspath(sys.argv[1])
    if not os.path.isfile(file_path): raise FileNotFoundError(file_path)
    started = time.perf_counter()
    result = MarkItDown(enable_plugins=False).convert_local(file_path)
    print(json.dumps({'markdown': result.text_content, 'pageCount': None, 'processingTimeMs': round((time.perf_counter() - started) * 1000)}))

if __name__ == '__main__':
    try: main()
    except Exception as error: print(str(error), file=sys.stderr); sys.exit(1)
