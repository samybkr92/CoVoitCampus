"""
Development / academic demonstration seed script for CoVoitCampus.
Creates fictional student users (strictly single active role: Driver OR Passenger),
inter-municipality rides, and sample bookings.
Run after applying Alembic migrations:
    cd backend && .venv/bin/python seed.py
"""

from datetime import UTC, datetime, timedelta
from decimal import Decimal

from sqlalchemy import select

from app.core.database import Base, SessionLocal, engine
from app.core.security import hash_password
from app.models import Booking, BookingStatus, Ride, RideStatus, User
from app.services.pricing_service import calculate_booking_fare

DEMO_USERS = [
    {
        "display_name": "Yanis Benali (Demo)",
        "email": "yanis.driver@demo.covoitcampus.dz",
        "password": "DemoUser123!",
        "can_drive": True,
        "can_ride": False,
        "university": "USTHB — Bab Ezzouar",
        "usual_departure_municipality": "Rouiba",
        "bio": "Master 2 Computer Science student driving fellow students from Rouiba to USTHB.",
    },
    {
        "display_name": "Meriem Khelifi (Demo)",
        "email": "meriem.driver@demo.covoitcampus.dz",
        "password": "DemoUser123!",
        "can_drive": True,
        "can_ride": False,
        "university": "Université de Béjaïa — Campus Amizour",
        "usual_departure_municipality": "El Kseur",
        "bio": "Architecture student driving daily along northern campus corridors.",
    },
    {
        "display_name": "Sofiane Haddad (Demo)",
        "email": "sofiane.passenger@demo.covoitcampus.dz",
        "password": "DemoUser123!",
        "can_drive": False,
        "can_ride": True,
        "university": "USTHB — Bab Ezzouar",
        "usual_departure_municipality": "Réghaïa",
        "bio": "L3 Electronics student booking morning campus carpools.",
    },
    {
        "display_name": "Lina Mansouri (Demo)",
        "email": "lina.passenger@demo.covoitcampus.dz",
        "password": "DemoUser123!",
        "can_drive": False,
        "can_ride": True,
        "university": "Université de Blida 1 — Soumaa",
        "usual_departure_municipality": "Boufarik",
        "bio": "Biomedical engineering student commuting between Blida and Algiers.",
    },
    {
        "display_name": "Karim Boudiaf",
        "email": "karim.driver@demo.covoitcampus.dz",
        "password": "DemoUser123!",
        "can_drive": True,
        "can_ride": False,
        "university": "Université d'Alger 1 — Benyoucef Benkhedda",
        "usual_departure_municipality": "Birkhadem",
        "bio": "Daily commuter along the Ben Aknoun – Alger Centre axis with morning departures.",
    },
    {
        "display_name": "Amira Ziane",
        "email": "amira.driver@demo.covoitcampus.dz",
        "password": "DemoUser123!",
        "can_drive": True,
        "can_ride": False,
        "university": "Université Mouloud Mammeri — Hasnaoua",
        "usual_departure_municipality": "Azazga",
        "bio": "Regular driver between Azazga, Draâ Ben Khedda, and Hasnaoua campus.",
    },
    {
        "display_name": "Walid Brahimi",
        "email": "walid.driver@demo.covoitcampus.dz",
        "password": "DemoUser123!",
        "can_drive": True,
        "can_ride": False,
        "university": "Université M'Hamed Bougara — Boumerdès",
        "usual_departure_municipality": "Boudouaou",
        "bio": "Regular Boumerdès – East Algiers commuter with AC sedan and punctual stops.",
    },
    {
        "display_name": "Nadia Taleb",
        "email": "nadia.driver@demo.covoitcampus.dz",
        "password": "DemoUser123!",
        "can_drive": True,
        "can_ride": False,
        "university": "Université d'Alger 3 — Dely Ibrahim",
        "usual_departure_municipality": "Zéralda",
        "bio": "Coastal highway driver serving West Algiers and Blida corridors.",
    },
    {
        "display_name": "Yacine Rahmani",
        "email": "yacine.driver@demo.covoitcampus.dz",
        "password": "DemoUser123!",
        "can_drive": True,
        "can_ride": False,
        "university": "Université de Béjaïa — Campus Targa Ouzemmour",
        "usual_departure_municipality": "Akbou",
        "bio": "Soummam valley driver connecting Akbou, Sidi Aïch, and Targa Ouzemmour.",
    },
]


def run_seed() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        users_by_email: dict[str, User] = {}
        for item in DEMO_USERS:
            existing = db.scalar(select(User).where(User.email == item["email"]))
            if existing is None:
                user = User(
                    display_name=item["display_name"],
                    email=item["email"],
                    password_hash=hash_password(item["password"]),
                    can_drive=item["can_drive"],
                    can_ride=item["can_ride"],
                    university=item["university"],
                    usual_departure_municipality=item["usual_departure_municipality"],
                    bio=item["bio"],
                )
                db.add(user)
                db.flush()
                users_by_email[item["email"]] = user
            else:
                existing.can_drive = item["can_drive"]
                existing.can_ride = item["can_ride"]
                db.add(existing)
                users_by_email[item["email"]] = existing

        now = datetime.now(UTC).replace(minute=0, second=0, microsecond=0)
        yanis = users_by_email["yanis.driver@demo.covoitcampus.dz"]
        meriem = users_by_email["meriem.driver@demo.covoitcampus.dz"]
        karim = users_by_email["karim.driver@demo.covoitcampus.dz"]
        amira = users_by_email["amira.driver@demo.covoitcampus.dz"]
        walid = users_by_email["walid.driver@demo.covoitcampus.dz"]
        nadia = users_by_email["nadia.driver@demo.covoitcampus.dz"]
        yacine = users_by_email["yacine.driver@demo.covoitcampus.dz"]
        sofiane = users_by_email["sofiane.passenger@demo.covoitcampus.dz"]
        lina = users_by_email["lina.passenger@demo.covoitcampus.dz"]

        rides_spec = [
            Ride(
                driver_id=yanis.id,
                departure_location="Rouiba",
                departure_lat=36.7383,
                departure_lon=3.2808,
                destination_campus="USTHB — Bab Ezzouar",
                destination_lat=36.7118,
                destination_lon=3.1806,
                departure_at=now + timedelta(days=1, hours=7),
                distance_km=Decimal("12.40"),
                estimated_duration_min=20,
                initial_capacity=3,
                available_seats=2,
                base_fare_dzd=Decimal("120"),
                comfort_available=True,
                notes="Meeting point near Rouiba central station. Punctual departure.",
                waypoints=["Dar El Beïda"],
                status=RideStatus.PUBLISHED,
            ),
            Ride(
                driver_id=yanis.id,
                departure_location="Réghaïa",
                departure_lat=36.7358,
                departure_lon=3.3403,
                destination_campus="USTHB — Bab Ezzouar",
                destination_lat=36.7118,
                destination_lon=3.1806,
                departure_at=now + timedelta(days=2, hours=8),
                distance_km=Decimal("18.60"),
                estimated_duration_min=26,
                initial_capacity=3,
                available_seats=3,
                base_fare_dzd=Decimal("150"),
                comfort_available=True,
                notes="Room for backpacks in the trunk.",
                waypoints=["Rouiba", "Dar El Beïda"],
                status=RideStatus.PUBLISHED,
            ),
            Ride(
                driver_id=meriem.id,
                departure_location="El Kseur",
                departure_lat=36.6794,
                departure_lon=4.8556,
                destination_campus="Université de Béjaïa — Campus Amizour",
                destination_lat=36.6431,
                destination_lon=4.9019,
                departure_at=now + timedelta(days=1, hours=9),
                distance_km=Decimal("9.80"),
                estimated_duration_min=16,
                initial_capacity=3,
                available_seats=3,
                base_fare_dzd=Decimal("100"),
                comfort_available=True,
                notes="Direct morning trip to Amizour campus gate.",
                waypoints=None,
                status=RideStatus.PUBLISHED,
            ),
            Ride(
                driver_id=meriem.id,
                departure_location="Boufarik",
                departure_lat=36.5741,
                departure_lon=2.9121,
                destination_campus="Université de Blida 1 — Soumaa",
                destination_lat=36.5045,
                destination_lon=2.8781,
                departure_at=now + timedelta(days=1, hours=12),
                distance_km=Decimal("14.20"),
                estimated_duration_min=22,
                initial_capacity=2,
                available_seats=2,
                base_fare_dzd=Decimal("140"),
                comfort_available=False,
                notes="Calm ride; no smoking.",
                waypoints=None,
                status=RideStatus.PUBLISHED,
            ),
            Ride(
                driver_id=yanis.id,
                departure_location="Tipaza",
                departure_lat=36.5897,
                departure_lon=2.4475,
                destination_campus="Université d'Alger 3 — Dely Ibrahim",
                destination_lat=36.7519,
                destination_lon=2.9814,
                departure_at=now + timedelta(days=3, hours=8),
                distance_km=Decimal("63.50"),
                estimated_duration_min=62,
                initial_capacity=3,
                available_seats=3,
                base_fare_dzd=Decimal("320"),
                comfort_available=True,
                notes="Highway coastal route via Zéralda.",
                waypoints=["Zéralda"],
                status=RideStatus.PUBLISHED,
            ),
            Ride(
                driver_id=karim.id,
                departure_location="Birkhadem",
                departure_lat=36.715,
                departure_lon=3.0503,
                destination_campus="Université d'Alger 1 — Benyoucef Benkhedda",
                destination_lat=36.7728,
                destination_lon=3.0588,
                departure_at=now + timedelta(days=1, hours=8),
                distance_km=Decimal("8.40"),
                estimated_duration_min=18,
                initial_capacity=3,
                available_seats=3,
                base_fare_dzd=Decimal("110"),
                comfort_available=True,
                notes="Direct via Hydra and Rue Didouche Mourad. Trunk space available.",
                waypoints=["Hydra"],
                status=RideStatus.PUBLISHED,
            ),
            Ride(
                driver_id=karim.id,
                departure_location="Draria",
                departure_lat=36.7061,
                departure_lon=2.9994,
                destination_campus="Université d'Alger 3 — Dely Ibrahim",
                destination_lat=36.7519,
                destination_lon=2.9814,
                departure_at=now + timedelta(days=2, hours=10),
                distance_km=Decimal("7.50"),
                estimated_duration_min=15,
                initial_capacity=4,
                available_seats=3,
                base_fare_dzd=Decimal("100"),
                comfort_available=True,
                notes="Pickup near Draria roundabout; A/C on.",
                waypoints=["El Achour"],
                status=RideStatus.PUBLISHED,
            ),
            Ride(
                driver_id=amira.id,
                departure_location="Azazga",
                departure_lat=36.7447,
                departure_lon=4.3722,
                destination_campus="Université Mouloud Mammeri — Hasnaoua",
                destination_lat=36.6967,
                destination_lon=4.0575,
                departure_at=now + timedelta(days=1, hours=7),
                distance_km=Decimal("34.20"),
                estimated_duration_min=38,
                initial_capacity=3,
                available_seats=3,
                base_fare_dzd=Decimal("220"),
                comfort_available=True,
                notes="Morning departure from Azazga station toward Hasnaoua main gate.",
                waypoints=["Freha"],
                status=RideStatus.PUBLISHED,
            ),
            Ride(
                driver_id=amira.id,
                departure_location="Draâ Ben Khedda",
                departure_lat=36.7339,
                departure_lon=3.9622,
                destination_campus="Université Mouloud Mammeri — Hasnaoua",
                destination_lat=36.6967,
                destination_lon=4.0575,
                departure_at=now + timedelta(days=2, hours=9),
                distance_km=Decimal("11.80"),
                estimated_duration_min=19,
                initial_capacity=3,
                available_seats=2,
                base_fare_dzd=Decimal("120"),
                comfort_available=False,
                notes="Quick corridor trip along RN12 to Hasnaoua.",
                waypoints=None,
                status=RideStatus.PUBLISHED,
            ),
            Ride(
                driver_id=walid.id,
                departure_location="Boudouaou",
                departure_lat=36.7273,
                departure_lon=3.4097,
                destination_campus="Université M'Hamed Bougara — Boumerdès",
                destination_lat=36.7565,
                destination_lon=3.4731,
                departure_at=now + timedelta(days=1, hours=8),
                distance_km=Decimal("9.60"),
                estimated_duration_min=16,
                initial_capacity=3,
                available_seats=3,
                base_fare_dzd=Decimal("110"),
                comfort_available=True,
                notes="Pickup opposite Boudouaou post office; drop at main campus gate.",
                waypoints=["Corso"],
                status=RideStatus.PUBLISHED,
            ),
            Ride(
                driver_id=walid.id,
                departure_location="Boumerdès Centre",
                departure_lat=36.7664,
                departure_lon=3.4772,
                destination_campus="USTHB — Bab Ezzouar",
                destination_lat=36.7118,
                destination_lon=3.1806,
                departure_at=now + timedelta(days=2, hours=7),
                distance_km=Decimal("31.40"),
                estimated_duration_min=34,
                initial_capacity=4,
                available_seats=4,
                base_fare_dzd=Decimal("200"),
                comfort_available=True,
                notes="RN5 corridor to Bab Ezzouar; flexible drop near tramway stop.",
                waypoints=["Réghaïa", "Rouiba"],
                status=RideStatus.PUBLISHED,
            ),
            Ride(
                driver_id=nadia.id,
                departure_location="Zéralda",
                departure_lat=36.7117,
                departure_lon=2.8422,
                destination_campus="Université d'Alger 3 — Dely Ibrahim",
                destination_lat=36.7519,
                destination_lon=2.9814,
                departure_at=now + timedelta(days=1, hours=8),
                distance_km=Decimal("16.90"),
                estimated_duration_min=24,
                initial_capacity=3,
                available_seats=2,
                base_fare_dzd=Decimal("150"),
                comfort_available=True,
                notes="Calm morning ride via Cheraga bypass. 5-min wait tolerance.",
                waypoints=["Chéraga"],
                status=RideStatus.PUBLISHED,
            ),
            Ride(
                driver_id=nadia.id,
                departure_location="Koléa",
                departure_lat=36.6389,
                departure_lon=2.7689,
                destination_campus="Université d'Alger 1 — Benyoucef Benkhedda",
                destination_lat=36.7728,
                destination_lon=3.0588,
                departure_at=now + timedelta(days=3, hours=9),
                distance_km=Decimal("33.80"),
                estimated_duration_min=39,
                initial_capacity=3,
                available_seats=3,
                base_fare_dzd=Decimal("210"),
                comfort_available=True,
                notes="Direct motorway route to central Algiers campus.",
                waypoints=["Zéralda", "Birkhadem"],
                status=RideStatus.PUBLISHED,
            ),
            Ride(
                driver_id=nadia.id,
                departure_location="Mouzaïa",
                departure_lat=36.4669,
                departure_lon=2.6894,
                destination_campus="Université de Blida 1 — Soumaa",
                destination_lat=36.5045,
                destination_lon=2.8781,
                departure_at=now + timedelta(days=4, hours=9),
                distance_km=Decimal("21.30"),
                estimated_duration_min=27,
                initial_capacity=3,
                available_seats=3,
                base_fare_dzd=Decimal("160"),
                comfort_available=False,
                notes="Direct morning trip across Chiffa – Blida toward Soumaa.",
                waypoints=["Blida"],
                status=RideStatus.PUBLISHED,
            ),
            Ride(
                driver_id=yacine.id,
                departure_location="Akbou",
                departure_lat=36.4581,
                departure_lon=4.535,
                destination_campus="Université de Béjaïa — Campus Targa Ouzemmour",
                destination_lat=36.7511,
                destination_lon=5.0419,
                departure_at=now + timedelta(days=1, hours=7),
                distance_km=Decimal("66.40"),
                estimated_duration_min=65,
                initial_capacity=3,
                available_seats=3,
                base_fare_dzd=Decimal("340"),
                comfort_available=True,
                notes=(
                    "Soummam corridor trip to Targa Ouzemmour; pickups in Sidi Aïch and El Kseur."
                ),
                waypoints=["Sidi Aïch", "El Kseur"],
                status=RideStatus.PUBLISHED,
            ),
            Ride(
                driver_id=yacine.id,
                departure_location="Sidi Aïch",
                departure_lat=36.6131,
                departure_lon=4.6886,
                destination_campus="Université de Béjaïa — Campus Targa Ouzemmour",
                destination_lat=36.7511,
                destination_lon=5.0419,
                departure_at=now + timedelta(days=2, hours=11),
                distance_km=Decimal("42.50"),
                estimated_duration_min=44,
                initial_capacity=3,
                available_seats=2,
                base_fare_dzd=Decimal("250"),
                comfort_available=True,
                notes="Midday departure from Sidi Aïch center to Béjaïa.",
                waypoints=["El Kseur"],
                status=RideStatus.PUBLISHED,
            ),
        ]

        existing_rides = db.scalars(select(Ride).where(Ride.status == RideStatus.PUBLISHED)).all()
        existing_by_key: dict[tuple[str, str, str], Ride] = {
            (r.driver_id, r.departure_location, r.destination_campus): r for r in existing_rides
        }

        persisted_rides: list[Ride] = []
        added_rides = 0
        for ride in rides_spec:
            key = (ride.driver_id, ride.departure_location, ride.destination_campus)
            existing_ride = existing_by_key.get(key)
            if existing_ride is None:
                db.add(ride)
                persisted_rides.append(ride)
                existing_by_key[key] = ride
                added_rides += 1
            else:
                persisted_rides.append(existing_ride)
        db.flush()

        existing_bookings_count = len(db.scalars(select(Booking)).all())
        if existing_bookings_count == 0:
            # Accepted booking on Yanis's first ride (available_seats is already 2 of 3)
            fare_acc = calculate_booking_fare(persisted_rides[0].base_fare_dzd, 1, True)
            db.add(
                Booking(
                    ride_id=persisted_rides[0].id,
                    passenger_id=sofiane.id,
                    seat_count=1,
                    front_seat_comfort=True,
                    base_fare_snapshot_dzd=fare_acc.base_fare_total_dzd,
                    comfort_surcharge_snapshot_dzd=fare_acc.comfort_surcharge_dzd,
                    total_fare_snapshot_dzd=fare_acc.total_fare_dzd,
                    status=BookingStatus.ACCEPTED,
                    passenger_note="I will wait near the main bus stop.",
                    decided_at=now,
                )
            )

            # Pending booking on Meriem's ride
            fare_pend = calculate_booking_fare(persisted_rides[2].base_fare_dzd, 1, False)
            db.add(
                Booking(
                    ride_id=persisted_rides[2].id,
                    passenger_id=sofiane.id,
                    seat_count=1,
                    front_seat_comfort=False,
                    base_fare_snapshot_dzd=fare_pend.base_fare_total_dzd,
                    comfort_surcharge_snapshot_dzd=fare_pend.comfort_surcharge_dzd,
                    total_fare_snapshot_dzd=fare_pend.total_fare_dzd,
                    status=BookingStatus.PENDING,
                    passenger_note="Joining for morning lecture.",
                )
            )

            # Pending booking on Yanis's first ride from Lina (Passenger) for demo
            fare_pend2 = calculate_booking_fare(persisted_rides[0].base_fare_dzd, 1, False)
            db.add(
                Booking(
                    ride_id=persisted_rides[0].id,
                    passenger_id=lina.id,
                    seat_count=1,
                    front_seat_comfort=False,
                    base_fare_snapshot_dzd=fare_pend2.base_fare_total_dzd,
                    comfort_surcharge_snapshot_dzd=fare_pend2.comfort_surcharge_dzd,
                    total_fare_snapshot_dzd=fare_pend2.total_fare_dzd,
                    status=BookingStatus.PENDING,
                    passenger_note="Need a ride to Bab Ezzouar campus.",
                )
            )

        db.commit()
        print(f"CoVoitCampus demo seed completed successfully ({added_rides} new rides added).")
    finally:
        db.close()


if __name__ == "__main__":
    run_seed()
