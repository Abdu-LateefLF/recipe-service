# Trending Recipes API

A Node.js/Express application with PostgreSQL and Redis running on Docker Compose.

## Prerequisites

- [Docker](https://www.docker.com/products/docker-desktop) (version 20.10+)
- [Docker Compose](https://docs.docker.com/compose/install/) (version 1.29+)
- Node.js 18+ (for local development without Docker)

## Quick Start

### 1. Set Up Environment Variables

Copy the example environment file:

```bash
cp .env.example .env
```

Edit `.env` if you need to customize the configuration:

```env
NODE_ENV=development
APP_PORT=3000
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=recipe_db
DB_PORT=5432
REDIS_PORT=6379
```

### 2. Start All Services

```bash
docker-compose up -d
```

This will:
- Build the Node.js/Express application image
- Start PostgreSQL (port 5432)
- Start Redis (port 6379)
- Start the Express app (port 3000)

All services will wait for dependencies to be healthy before starting.

### 3. Verify Services Are Running

```bash
docker-compose ps
```

Expected output should show all three services as "Up".

## Common Commands

### View Logs

```bash
# View all logs
docker-compose logs

# Follow logs from app only
docker-compose logs -f app

# View logs from specific service
docker-compose logs postgres
docker-compose logs redis
```

### Stop Services

```bash
# Stop all running services (keeps volumes)
docker-compose stop

# Stop and remove containers (keeps volumes)
docker-compose down

# Stop, remove containers, AND remove volumes (full cleanup)
docker-compose down -v
```

### Rebuild

```bash
# Rebuild the app image
docker-compose build

# Rebuild without cache
docker-compose build --no-cache

# Rebuild specific service
docker-compose build app
```

### Access Services

#### PostgreSQL

```bash
# Connect to database
docker exec -it recipe-service-postgres psql -U postgres -d recipe_db

# Common psql commands:
# \dt           - list tables
# \l            - list databases
# \q            - quit
```

#### Redis

```bash
# Access Redis CLI
docker exec -it recipe-service-redis redis-cli

# Common Redis commands:
# PING          - test connection
# KEYS *        - list all keys
# GET key       - get value
# SET key val   - set value
# FLUSHDB       - clear database
```

#### Express App

```bash
# Access app container shell
docker exec -it recipe-service-app sh

# View app logs in real-time
docker-compose logs -f app
```

## Testing

Run the test suite to validate concurrency, cache behavior, and API functionality:

```bash
# Run all tests
./test.sh

# Or with custom server URL
BASE_URL="http://localhost:3000" ./test.sh
```

The test suite includes:
- **Basic connectivity**: Health checks and endpoint validation
- **Concurrent reads**: 50+ simultaneous GET requests (cache consistency)
- **View count race conditions**: Concurrent increments to same counter
- **Concurrent updates**: Multiple simultaneous PUT requests (lock handling)
- **Cache coherency**: Write-through and invalidation verification
- **Rate limiting**: Enforcement of request limits
- **Error handling**: Invalid IDs and request validation
- **Burst load**: 200 concurrent requests
