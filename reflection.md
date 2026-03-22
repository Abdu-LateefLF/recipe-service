## Caching strategies used

### Cache-aside

Cache-aside is being used for the GET /recipes/:id and GET /recipes/trending endpoints.

The application talks to both the cache and the database. When a request first comes in, the application checks the cache. If there is a cache hit, then the result is returned. Otherwise, we query the database, then update the cache, and finally return the result.

#### Trade-offs

Cache-aside works very well in cases where an item is read frequently. It adds some additional logic in services, as the application handles communicating with both the cache and the server. 

The key issue is choosing which write strategy/ttl to use to ensure that the cache remains up-to-date, and this depends on the frequency of writes, and how important having the most recent information is.

#### Failure Case Analysis

If the cache fails, all reads will go to the database, which will greatly reduce performance.

If the database fails, reads will continue to be read from the cache until the values expire. This means that things will continue to work for some time, and interruptions may not be felt. Once values do expire, reads  as they try to hit the database.

### Write-Through

Write-Through are being used in the PUT /recipes/:id endpoint (controlled by a parameter). 

When a request is made to update the recipe, we save the change to the database, and then update the cache.

#### Trade-offs

Write-Through ensures that the cache is up-to-date, without additionals reads to the database after a write. However, every write request has to go to the database, so in situations where have a lot of writes the database is overloaded.

#### Failure Case Analysis

If the cache fails, write requests are still handled by the database. Nothing will be written to the cache, so when a read is made (after cache is back operational), a read will need be made to the database.

If the database fails, writes will fail completely.

### Cache-Invalidate on Write

Cache-Invalidate on Write is being used in the PUT /recipes/:id endpoint (controlled by a parameter).

When a request is made to update the recipe, we save the change to the database, and then invalidate the entry in the cache.

#### Trade-offs

Cache-Invalidate on Write ensures that the cache is up-to-date. However, every write request has to go to the database, and an additional database call must be made on the first read after a write (assuming that request colaesing is in place: out of scope for this project)

#### Failure Case Analysis

If the cache fails, write requests will go straight to the database as usual. Our attempts to invalidate the cache will fail but this is off little consequence if handled properly.

If the database fails, write requests to the database will fail and be lost, nothing is stored in the cache so all information will be lost.
