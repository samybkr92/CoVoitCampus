# CoVoitCampus — UML Modeling Documentation

All six diagrams below reflect the implemented backend models, services, API routes, and deployment architecture.

---

## 1. Use Case Diagram

```mermaid
flowchart LR
    Driver(["Student Driver"])
    Passenger(["Student Passenger"])

    subgraph CoVoitCampus["CoVoitCampus System"]
        UC1(["Register / Sign in / Manage Profile"])
        UC2(["Publish Ride & Estimate OSRM Fare"])
        UC3(["Edit or Cancel Owned Ride"])
        UC4(["Search & Filter Available Rides"])
        UC5(["Inspect Ride Details & Route Map"])
        UC6(["Request Seats + Front Seat Comfort"])
        UC7(["Accept or Reject Booking Requests"])
        UC8(["View & Cancel Own Bookings"])
        UC9(["Switch Active Role (Driver / Passenger)"])
    end

    Driver --> UC1
    Driver --> UC2
    Driver --> UC3
    Driver --> UC7
    Driver --> UC9

    Passenger --> UC1
    Passenger --> UC4
    Passenger --> UC5
    Passenger --> UC6
    Passenger --> UC8
    Passenger --> UC9
```

> **UC9** is allowed only when the account has no active published rides (Driver -> Passenger) and no
> pending/confirmed bookings (Passenger -> Driver); otherwise the API answers `409`
> (`active_rides_prevent_role_switch` / `active_bookings_prevent_role_switch`).

---

## 2. Class Diagram (Persisted Data Model)

```mermaid
classDiagram
    class RideStatus {
        <<enumeration>>
        PUBLISHED
        FULL
        COMPLETED
        CANCELLED
    }

    class BookingStatus {
        <<enumeration>>
        PENDING
        ACCEPTED
        REJECTED
        CANCELLED
    }

    class User {
        +UUID id
        +String display_name
        +String email
        +String password_hash
        +Boolean can_drive
        +Boolean can_ride
        +String university
        +String usual_departure_municipality
        +String avatar_url
        +String bio
        +DateTime created_at
        +DateTime updated_at
        +role() String
        +can_publish_rides() Boolean
        +can_request_bookings() Boolean
    }
    note for User "Invariant: can_drive XOR can_ride (exclusive active role)"

    class Ride {
        +UUID id
        +UUID driver_id
        +String departure_location
        +Float departure_lat
        +Float departure_lon
        +String destination_campus
        +Float destination_lat
        +Float destination_lon
        +DateTime departure_at
        +Decimal distance_km
        +Int estimated_duration_min
        +Int initial_capacity
        +Int available_seats
        +Decimal base_fare_dzd
        +Boolean comfort_available
        +Text notes
        +JSON waypoints
        +RideStatus status
        +DateTime created_at
        +DateTime updated_at
        +has_coordinates() Boolean
        +is_active() Boolean
    }

    class Booking {
        +UUID id
        +UUID ride_id
        +UUID passenger_id
        +Int seat_count
        +Boolean front_seat_comfort
        +Decimal base_fare_snapshot_dzd
        +Decimal comfort_surcharge_snapshot_dzd
        +Decimal total_fare_snapshot_dzd
        +BookingStatus status
        +String passenger_note
        +DateTime requested_at
        +DateTime decided_at
        +DateTime cancelled_at
        +DateTime updated_at
        +is_terminal() Boolean
    }

    class RouteCache {
        +UUID id
        +String cache_key
        +Decimal distance_km
        +Int duration_min
        +JSON geometry_geojson
        +DateTime created_at
        +DateTime expires_at
        +is_expired(at) Boolean
    }

    User "1" --> "0..*" Ride : drives
    User "1" --> "0..*" Booking : requests
    Ride "1" --> "0..*" Booking : receives
    Ride ..> RouteCache : caches OSRM route
    Ride ..> RideStatus
    Booking ..> BookingStatus
```

---

## 3. Sequence Diagram (Critical Flow: Ride Publication & Atomic Booking Acceptance)

```mermaid
sequenceDiagram
    actor Driver
    participant UI as React Frontend
    participant API as FastAPI Router
    participant Svc as Ride / Booking Service
    participant DB as PostgreSQL
    participant OSRM as OSRM Routing API

    %% Ride publication with OSRM + 2h conflict check
    Driver->>UI: Fill route, date/time, seats, fare
    UI->>API: POST /routing/estimate
    API->>Svc: estimate_route(coords)
    Svc->>DB: SELECT route_cache WHERE cache_key & not expired
    alt Cache miss
        Svc->>OSRM: GET /route/v1/driving/... (4s timeout)
        alt OSRM returns Ok
            OSRM-->>Svc: distance_km, duration_min, geojson
            Svc->>DB: UPSERT route_cache
            Svc-->>UI: 200 RouteEstimate + suggested_fare_dzd
        else OSRM timeout or error
            OSRM-->>Svc: Timeout / Error
            Svc-->>UI: 200 fallback_used=true + warning
        end
    else Cache hit
        Svc-->>UI: 200 cached distance + suggested_fare_dzd
    end

    Driver->>UI: Submit Publish Ride
    UI->>API: POST /rides (JWT)
    API->>Svc: create_ride(driver, payload)
    Svc->>DB: BEGIN + SELECT user FOR UPDATE
    Svc->>DB: SELECT active rides for driver
    alt Conflict < 2h or overlap
        Svc-->>API: ConflictError (409)
        API-->>UI: 409 driver_schedule_conflict
    else No conflict
        Svc->>DB: INSERT ride + COMMIT
        API-->>UI: 201 RideRead
    end

    %% Atomic booking acceptance
    Driver->>UI: Click Accept on PENDING booking
    UI->>API: PATCH /bookings/{id}/accept (JWT)
    API->>Svc: accept_booking(booking_id, driver)
    Svc->>DB: BEGIN + SELECT Ride, Booking FOR UPDATE (canonical lock order)
    alt Ride full or concurrent seat conflict
        Svc->>DB: ROLLBACK
        API-->>UI: 409 Conflict (no overbooking)
    else Sufficient seats & valid owner
        Svc->>DB: Conditional UPDATE rides SET available_seats = available_seats - seat_count
        Svc->>DB: Freeze fare snapshot + UPDATE booking=ACCEPTED + COMMIT
        API-->>UI: 200 BookingRead
    end
```

---

## 4. State Machine Diagram (Booking Lifecycle)

```mermaid
stateDiagram-v2
    [*] --> PENDING : Passenger submits request\n[ride.status == PUBLISHED & available_seats >= seat_count]

    PENDING --> ACCEPTED : Driver accepts\n[driver owns ride & available_seats >= seat_count]\n/ decrement seats & freeze fare snapshot
    PENDING --> REJECTED : Driver declines\n[driver owns ride]
    PENDING --> CANCELLED : Passenger cancels\n[passenger owns booking & before departure]\nOR Driver cancels ride

    ACCEPTED --> CANCELLED : Passenger cancels\n[passenger owns booking & >= 60 min before departure]\n/ restore seats once\nOR Driver cancels ride

    REJECTED --> [*]
    CANCELLED --> [*]

    note right of REJECTED
        Terminal state.
        Forbidden: REJECTED -> ACCEPTED / PENDING.
    end note

    note right of CANCELLED
        Terminal state.
        Forbidden: CANCELLED -> CANCELLED (no double seat restore)
        or CANCELLED -> ACCEPTED.
    end note
```

---

## 5. Activity Diagram (Atomic Seat Validation & Front Seat Comfort Pricing)

```mermaid
flowchart TD
    Start([Start: Driver calls PATCH /bookings/id/accept]) --> TxStart[Begin Database Transaction]
    TxStart --> LockRows[Lock Ride then Booking rows\nSELECT ... FOR UPDATE]
    LockRows --> Exists{Booking & Ride\nexist?}
    Exists -- No --> Err404[Rollback -> Return 404 Not Found]
    Exists -- Yes --> Owner{current_user.id ==\nride.driver_id?}
    Owner -- No --> Err403[Rollback -> Return 403 Forbidden]
    Owner -- Yes --> StateCheck{booking.status == PENDING\nand ride.status == PUBLISHED?}
    StateCheck -- No --> Err409State[Rollback -> Return 409 Conflict]
    StateCheck -- Yes --> SeatCheck{ride.available_seats >=\nbooking.seat_count?}
    SeatCheck -- No --> Err409Seats[Rollback -> Return 409 Insufficient Seats]
    SeatCheck -- Yes --> CondUpdate["Conditional SQL Update:\nUPDATE rides SET available_seats = available_seats - seat_count\nWHERE id = ride_id AND available_seats >= seat_count"]
    CondUpdate --> RowOk{rowcount == 1?}
    RowOk -- No --> Err409Race[Rollback -> Return 409 Concurrent Conflict]
    RowOk -- Yes --> FullCheck{available_seats == 0?}
    FullCheck -- Yes --> MarkFull[Set ride.status = FULL]
    FullCheck -- No --> CalcFare
    MarkFull --> CalcFare["Compute Decimal Fare:\nbase_total = round_dzd(base_fare * seat_count)\ncomfort = front_seat_comfort ? round_dzd(base_fare * 0.25) : 0\ntotal = base_total + comfort"]
    CalcFare --> Freeze[Freeze fare snapshot on Booking\nSet status = ACCEPTED, decided_at = UTC now]
    Freeze --> Commit[Commit Transaction]
    Commit --> Ok200([Return 200 OK with BookingRead])
```

---

## 6. Deployment Diagram

```mermaid
flowchart LR
    Browser["Student Browser\nReact SPA + Leaflet Map"]
    Frontend["Frontend Service\nVite Static SPA (Vercel CDN)"]
    Backend["Backend API Service\nFastAPI Serverless Function (/api/*)\nVercel Services"]
    Database[("Neon Serverless PostgreSQL\nmain (prod) / dev (preview & local)\naws-eu-central-1")]
    OSRM["OSRM Public Routing\nrouter.project-osrm.org"]
    OSM["OpenStreetMap Tiles & Nominatim\ntile.openstreetmap.org"]

    Browser -- "HTTPS (Static Assets)" --> Frontend
    Browser -- "HTTPS / REST JSON (JWT Bearer)" --> Backend
    Browser -- "HTTPS (Map Tiles)" --> OSM
    Backend -- "TLS / PostgreSQL Wire (SQLAlchemy + psycopg)" --> Database
    Backend -- "HTTPS / GeoJSON (4s timeout + DB cache)" --> OSRM
    Backend -- "HTTPS / JSON (3s timeout, optional geocode)" --> OSM
```

### 6b. Alternative Topology (Render backend, `render.yaml`)

```mermaid
flowchart LR
    Browser["Student Browser\nReact SPA + Leaflet Map"]
    Frontend["Frontend Static Hosting\nVercel / Cloudflare Pages / Firebase Hosting"]
    Backend["Backend API Service\nFastAPI in Docker\nRender Web Service (free)"]
    Database[("PostgreSQL\nNeon / Supabase")]
    OSRM["OSRM Public Routing\nrouter.project-osrm.org"]
    OSM["OpenStreetMap Tiles\ntile.openstreetmap.org"]

    Browser -- "HTTPS (Static Assets)" --> Frontend
    Browser -- "HTTPS / REST JSON (JWT Bearer, CORS allowlist)" --> Backend
    Browser -- "HTTPS (Map Tiles)" --> OSM
    Backend -- "TLS / PostgreSQL Wire (SQLAlchemy + psycopg)" --> Database
    Backend -- "HTTPS / GeoJSON (4s timeout + DB cache)" --> OSRM
```
