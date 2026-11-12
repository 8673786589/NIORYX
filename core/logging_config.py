import logging
import logging.config
import os


def configure_logging():
    """Configure NIORYX application logging."""

    log_directory = "logs"
    os.makedirs(log_directory, exist_ok=True)

    log_file = os.path.join(
        log_directory,
        "nioryx.log"
    )

    logging.config.dictConfig({
        "version": 1,
        "disable_existing_loggers": False,
        "formatters": {
            "standard": {
                "format": (
                    "%(asctime)s | %(levelname)s | "
                    "%(name)s | %(message)s"
                ),
                "datefmt": "%Y-%m-%d %H:%M:%S"
            }
        },
        "handlers": {
            "console": {
                "class": "logging.StreamHandler",
                "level": "INFO",
                "formatter": "standard",
                "stream": "ext://sys.stdout"
            },
            "file": {
                "class": "logging.handlers.RotatingFileHandler",
                "level": "DEBUG",
                "formatter": "standard",
                "filename": log_file,
                "maxBytes": 5242880,
                "backupCount": 5,
                "encoding": "utf-8"
            }
        },
        "root": {
            "level": "DEBUG",
            "handlers": ["console", "file"]
        }
    })

    logging.getLogger("nioryx").info(
        "NIORYX logging system initialized."
    )
