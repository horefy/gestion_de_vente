"""
ASGI config for marketplace project.
"""

import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'marketplace.settings')
django.setup()

from django.core.asgi import get_asgi_application

application = get_asgi_application()
