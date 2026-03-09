# Base image
FROM python:3.11-slim

# Set working directory inside container
WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements file first (for better caching)
COPY requirements.txt .

# Install dependencies
RUN pip install --no-cache-dir -r requirements.txt

# Copy the entire project content
COPY . .

# Create volume mount point for persistent data
VOLUME ["/app/instance"]

# Expose the communication port
EXPOSE 5000

# Set essential environment variables
ENV FLASK_APP=app.py
ENV PYTHONUNBUFFERED=1
ENV DEBUG=False
ENV SECRET_KEY=satranc-ustasi-production-key-2026

# Run the project
CMD ["python", "app.py"]
