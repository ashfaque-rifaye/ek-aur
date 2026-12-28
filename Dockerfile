FROM python:3.12-slim
WORKDIR /srv
COPY requirements-live.txt .
RUN pip install --no-cache-dir -r requirements-live.txt
COPY app app
RUN mkdir -p .cache && chmod 777 .cache
ENV PORT=7860
EXPOSE 7860
CMD ["sh", "-c", "uvicorn app.server:app --host 0.0.0.0 --port $PORT --proxy-headers"]
