"""Fixtures."""

from unittest.mock import patch

import pytest


@pytest.fixture
def setup(recorder_mock, enable_custom_integrations):
    """Recorder must start before hass; the frontend package is not installed in tests."""
    with (
        patch("homeassistant.components.frontend.async_setup", return_value=True),
        patch("custom_components.room_climate.add_extra_js_url") as js,
    ):
        yield js
