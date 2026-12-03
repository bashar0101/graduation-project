FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    DATA_DIR=/data \
    ARTIFACTS_DIR=/artifacts \
    HOST=0.0.0.0 \
    PORT=5000
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY *.py ./
EXPOSE 5000
HEALTHCHECK --interval=10s --timeout=5s --start-period=15m --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:5000/health', timeout=4)"
# Builds the recipe index on first start (if it is missing), then serves the API.
CMD ["python", "entrypoint.py"]
