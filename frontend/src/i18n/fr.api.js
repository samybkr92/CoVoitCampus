// French translations of the API's static error messages (backend/app/**). The API
// answers in English; lib/api.js translates them with translate() when French is active.
export const FR_API = {
  "An account with this email already exists.": "Un compte existe déjà avec cet e-mail.",
  "Invalid email or password.": "E-mail ou mot de passe invalide.",
  "Session expired or invalid token.": "Session expirée ou jeton invalide.",
  "Missing or invalid authorization token.": "Jeton d'autorisation manquant ou invalide.",
  "Booking not found.": "Réservation introuvable.",
  "Ride not found.": "Trajet introuvable.",
  "User not found.": "Utilisateur introuvable.",
  "This ride has been cancelled.": "Ce trajet a été annulé.",
  "This ride is already cancelled.": "Ce trajet est déjà annulé.",
  "This ride is currently full.": "Ce trajet est complet.",
  "Completed rides cannot be cancelled.": "Les trajets terminés ne peuvent pas être annulés.",
  "Cannot accept bookings after departure.":
    "Impossible d'accepter des réservations après le départ.",
  "Cannot accept bookings on a cancelled ride.":
    "Impossible d'accepter des réservations sur un trajet annulé.",
  "Only the ride owner can cancel this ride.": "Seul le propriétaire du trajet peut l'annuler.",
  "Only the ride owner can edit this ride.": "Seul le propriétaire du trajet peut le modifier.",
  "Only the ride driver can accept booking requests.":
    "Seul le conducteur du trajet peut accepter les demandes de réservation.",
  "Only the ride driver can reject booking requests.":
    "Seul le conducteur du trajet peut refuser les demandes de réservation.",
  "Only the ride owner can view booking requests for this ride.":
    "Seul le propriétaire du trajet peut voir les demandes de réservation de ce trajet.",
  "You already have an active booking request for this ride.":
    "Vous avez déjà une demande de réservation active pour ce trajet.",
  "You can only cancel your own bookings.": "Vous ne pouvez annuler que vos propres réservations.",
  "You cannot book seats on your own ride.":
    "Vous ne pouvez pas réserver de places sur votre propre trajet.",
  "Accepted bookings cannot be cancelled online less than 60 minutes before departure.":
    "Les réservations acceptées ne peuvent pas être annulées en ligne moins de 60 minutes avant le départ.",
  "Cannot modify fare or comfort availability while pending or accepted bookings exist.":
    "Impossible de modifier le tarif ou l'option confort tant que des réservations sont en attente ou acceptées.",
  "Departure date and time must be in the future.":
    "La date et l'heure de départ doivent être dans le futur.",
  "Updated departure time must be in the future.":
    "La nouvelle heure de départ doit être dans le futur.",
  "Enable driver capability in your profile before publishing a ride.":
    "Activez la capacité conducteur dans votre profil avant de publier un trajet.",
  "Enable passenger capability in your profile before requesting a booking.":
    "Activez la capacité passager dans votre profil avant de demander une réservation.",
  "Front Seat Comfort is not offered on this ride.":
    "Le Confort siège avant n'est pas proposé sur ce trajet.",
  "Seat availability changed concurrently; not enough seats remain.":
    "La disponibilité a changé simultanément ; il ne reste pas assez de places.",
  "You cannot register as both Driver and Passenger at the same time.":
    "Vous ne pouvez pas vous inscrire à la fois comme Conducteur et Passager.",
  "Keep one active role: Driver or Passenger.":
    "Gardez un seul rôle actif : Conducteur ou Passager.",
  "Choose one account role: Driver or Passenger.":
    "Choisissez un rôle de compte : Conducteur ou Passager.",
  "Display name must contain at least 2 characters.":
    "Le nom affiché doit contenir au moins 2 caractères.",
  "Location name must be at least 2 characters.":
    "Le nom du lieu doit contenir au moins 2 caractères.",
  "Avatar URL must start with http:// or https://":
    "L'URL de l'avatar doit commencer par http:// ou https://",
  "At least 1 seat must be requested.": "Au moins 1 place doit être demandée.",
  "Available seats cannot exceed initial capacity.":
    "Les places disponibles ne peuvent pas dépasser la capacité initiale.",
  "Request failed.": "La requête a échoué.",
  "User account no longer exists.": "Ce compte utilisateur n'existe plus.",
  "An unexpected interface error occurred.": "Une erreur d'interface inattendue s'est produite.",
  "Your session and ride data remain safe.":
    "Votre session et vos données de trajet restent en sécurité.",
  "Publish rides and set your price and seats.":
    "Publiez des trajets et fixez votre prix et vos places.",
  "Accept or decline booking requests.": "Acceptez ou refusez les demandes de réservation.",
  "You can't book seats while in Driver mode.":
    "Vous ne pouvez pas réserver de places en mode Conducteur.",
  "Search rides and book seats.": "Cherchez des trajets et réservez des places.",
  "Track your bookings in one place.": "Suivez toutes vos réservations au même endroit.",
  "You can't publish rides while in Passenger mode.":
    "Vous ne pouvez pas publier de trajets en mode Passager.",
  "Invalid token subject.": "Jeton invalide : identifiant d'utilisateur incorrect.",
  "Booking state changed concurrently; cancellation aborted.":
    "L'état de la réservation a changé simultanément ; annulation interrompue.",
  "Could not restore ride seats safely.":
    "Impossible de restituer les places du trajet en toute sécurité.",
};
