from datetime import timedelta

from sqlalchemy.orm import Session




def detect_suspicious_activity(db: Session, Event):
    events = db.query(Event).order_by(Event.timestamp.asc()).all()

    incidents = []

    for usb_event in events:
        if usb_event.event_type != "USB_CONNECTED":
            continue

        window_end = usb_event.timestamp + timedelta(minutes=10)

        related_events = [
            event for event in events
            if usb_event.timestamp <= event.timestamp <= window_end
        ]

        sensitive_access = any(
            event.event_type == "SENSITIVE_FILE_ACCESS"
            for event in related_events
        )

        network_activity = any(
            event.event_type == "NETWORK_CONNECTION"
            for event in related_events
        )

        if sensitive_access and network_activity:
            incidents.append({
                "rule": "USB_FILE_NETWORK_ACTIVITY",
                "description": (
                    "USB connection followed by sensitive file access "
                    "and network activity within 10 minutes."
                ),
                "severity": "high",
                "trigger_event_id": usb_event.id
            })

    return incidents
