"""Règles de cohérence des clients. Numéros canoniques internationaux E.164."""
import re
from datetime import date
import phonenumbers as pn

PHONE_COUNTRIES = {region: pn.country_code_for_region(region)
                   for region in sorted(pn.SUPPORTED_REGIONS)}

def valid_name(value):
    return isinstance(value, str) and 1 <= len(value) <= 20 and value.isalpha()

def valid_phone(value, region=None):
    if not isinstance(value, str) or not re.fullmatch(r"\+[1-9][0-9]{1,14}", value):
        return False
    try:
        number = pn.parse(value, None)
        return (pn.is_valid_number(number)
                and pn.region_code_for_number(number) in PHONE_COUNTRIES
                and pn.format_number(number, pn.PhoneNumberFormat.E164) == value
                and (region is None or region in PHONE_COUNTRIES
                     and pn.is_valid_number_for_region(number, region)))
    except (pn.NumberParseException, TypeError):
        return False

def phone_parts(value):
    if valid_phone(value):
        number = pn.parse(value, None)
        return pn.region_code_for_number(number), pn.national_significant_number(number)
    return None, value

def permit_dates(obtained, expires, today=None):
    """Renvoie un message si la fiche permis est incohérente."""
    today = today or date.today()
    if obtained is None:
        return "Date d’obtention du permis manquante : régularisez la fiche client."
    if obtained > today:
        return "La date d’obtention du permis ne peut pas être future."
    if expires is None or expires <= obtained:
        return "L’expiration du permis doit être strictement postérieure à son obtention."
    eligible = two_years_after(obtained)
    if eligible is None or eligible > today:
        when = eligible.strftime("%d/%m/%Y") if eligible else "date invalide"
        return f"Deux ans de permis requis (2 ans révolus). Inscription possible le {when}."
    return None

def two_years_after(value):
    """Deux années calendaires, comme DATE_ADD de MySQL (29 février -> 28 février)."""
    if value.year > 9997:
        return None
    try:
        return value.replace(year=value.year + 2)
    except ValueError:
        return value.replace(year=value.year + 2, day=28)

def permit_period(obtained, expires, start, finish, today=None):
    reason = permit_dates(obtained, expires, today)
    if reason:
        return reason
    earliest = two_years_after(obtained)
    if earliest is None or start < earliest:
        return "Le permis doit avoir au moins 2 ans à la date de début prévue."
    if finish > expires:
        return "Le permis doit être valable jusqu’à la date de fin prévue incluse."
    return None
