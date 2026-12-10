"""Starter tests for shipping_cost. Lab 5.1 asks you to extend this file.

Run with:  python3 -m pytest -q test_shipping.py
"""
import pytest

from shipping import shipping_cost


def test_light_domestic_parcel():
    # Arrange / Act
    cost = shipping_cost(0.5, "US")
    # Assert
    assert cost == 500


def test_rejects_zero_weight():
    with pytest.raises(ValueError):
        shipping_cost(0, "US")
