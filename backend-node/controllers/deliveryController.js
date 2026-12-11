const supabase = require("../config/db");

// Assign delivery
const assignDelivery = async (req, res) => {
  try {
    const { order_id, delivery_manager_id, estimated_delivery_date } = req.body;

    const { data, error } = await supabase
      .from("deliveries")
      .insert([{
        order_id,
        delivery_manager_id,
        delivery_status: "pending",
        estimated_delivery_date,
      }])
      .select("*, users(name, phone)")
      .single();

    if (error) throw error;

    res.status(201).json({
      message: "Delivery assigned successfully",
      delivery: data,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Update delivery status
const updateDeliveryStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { delivery_status, delivered_date, delivery_note } = req.body;

    const { data, error } = await supabase
      .from("deliveries")
      .update({ delivery_status, delivered_date, delivery_note })
      .eq("delivery_id", id)
      .select()
      .single();

    if (error) throw error;

    // Propagate delivery status to the orders table
    if (delivery_status) {
      const { error: orderError } = await supabase
        .from("orders")
        .update({ order_status: delivery_status })
        .eq("order_id", data.order_id);

      if (orderError) {
        console.error("❌ Failed to update order status:", orderError.message);
      }

      const dispatchStatuses = ['handed to delivery service', 'out for delivery', 'dispatched', 'shipped'];
      if (delivery_status && dispatchStatuses.includes(delivery_status.toLowerCase())) {
        try {
          const { sendOrderHandedToDeliveryEmail } = require("../services/emailService");
          await sendOrderHandedToDeliveryEmail(data.order_id);
        } catch (emailErr) {
          console.error("❌ Failed to send handed to courier email:", emailErr);
        }
      }
    }

    res.json({
      message: "Delivery status updated successfully",
      delivery: data,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get deliveries for manager
const getDeliveries = async (req, res) => {
  try {
    const { user_id, role } = req.user || {};

    let query = supabase
      .from("deliveries")
      .select("*, orders(*, users(name), order_items(*, products(*))), users(name)")
      .order("created_at", { ascending: false });

    // If role is delivery_manager, check if manager has assigned items first
    if (role === "delivery_manager" && user_id) {
      const { data: managerData, error: managerErr } = await supabase
        .from("deliveries")
        .select("*, orders(*, users(name), order_items(*, products(*))), users(name)")
        .eq("delivery_manager_id", user_id)
        .order("created_at", { ascending: false });

      if (!managerErr && managerData && managerData.length > 0) {
        return res.json(managerData);
      }
    }

    // Fallback or Admin view: return all deliveries
    const { data, error } = await query;
    if (error) throw error;

    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get delivery by order ID
const getDeliveryByOrderId = async (req, res) => {
  try {
    const { orderId } = req.params;

    const { data, error } = await supabase
      .from("deliveries")
      .select("*, users(name, phone)")
      .eq("order_id", orderId)
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        return res.json(null);
      }
      throw error;
    }

    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Google Maps Platform Integration Utilities
const axios = require("axios");

// Haversine distance formula fallback
const haversineDistance = (lat1, lon1, lat2, lon2) => {
  const toRad = (x) => (x * Math.PI) / 180;
  const R = 6371; // Earth's radius in km

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
    Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) *
    Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

// Polyline Decoder for Google Routes API v2 response
const decodePolyline = (encoded) => {
  if (!encoded) return [];
  let len = encoded.length;
  let index = 0;
  let array = [];
  let lat = 0;
  let lng = 0;

  while (index < len) {
    let b;
    let shift = 0;
    let result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    let dlat = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
    lat += dlat;

    shift = 0;
    result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    let dlng = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
    lng += dlng;

    array.push([lat * 1e-5, lng * 1e-5]);
  }
  return array;
};

// Delivery configurations
const DELIVERY_CONFIG = {
  shopLocation: { lat: 7.6239, lng: 80.2433 },
  zones: [
    { name: 'Near', maxDistance: 50, fee: 200, minDays: 1, maxDays: 2 },
    { name: 'Medium', maxDistance: 150, fee: 250, minDays: 1, maxDays: 2 },
    { name: 'Far', maxDistance: 250, fee: 300, minDays: 2, maxDays: 3 },
    { name: 'Remote', maxDistance: Infinity, fee: 350, minDays: 3, maxDays: 5 }
  ],
  expressSurcharge: 300,
  expressMaxZone: 'Far',
  highValueThreshold: 50000
};

// Pre-defined Nearest Cities for Sri Lanka (reliable fallback coordinates)
const NEAREST_CITIES = {
  'kandy': { lat: 7.2906, lng: 80.6337, name: 'Kandy' },
  'peradeniya': { lat: 7.2711, lng: 80.5925, name: 'Peradeniya' },
  'kurunegala': { lat: 7.4863, lng: 80.3647, name: 'Kurunegala' },
  'wariyapola': { lat: 7.6239, lng: 80.2433, name: 'Wariyapola' },
  'kegalle': { lat: 7.2513, lng: 80.3464, name: 'Kegalle' },
  'gampaha': { lat: 7.0873, lng: 79.9924, name: 'Gampaha' },
  'colombo': { lat: 6.9271, lng: 79.8612, name: 'Colombo' },
  'puttalam': { lat: 8.0362, lng: 79.8283, name: 'Puttalam' },
  'matale': { lat: 7.4675, lng: 80.6234, name: 'Matale' },
  'dambulla': { lat: 7.8742, lng: 80.6511, name: 'Dambulla' },
  'anuradhapura': { lat: 8.3114, lng: 80.4037, name: 'Anuradhapura' },
  'polonnaruwa': { lat: 7.9397, lng: 81.0003, name: 'Polonnaruwa' },
  'nuwara eliya': { lat: 6.9497, lng: 80.7891, name: 'Nuwara Eliya' },
  'galle': { lat: 6.0535, lng: 80.2117, name: 'Galle' },
  'matara': { lat: 5.9549, lng: 80.5550, name: 'Matara' },
  'badulla': { lat: 6.9934, lng: 81.0550, name: 'Badulla' },
  'jaffna': { lat: 9.6615, lng: 80.0255, name: 'Jaffna' },
  'trincomalee': { lat: 8.5711, lng: 81.2335, name: 'Trincomalee' },
  'batticaloa': { lat: 7.7170, lng: 81.7000, name: 'Batticaloa' }
};

// Internal delivery calculations engine (shared with order validation)
const getDeliveryCalculationsInternal = async (streetAddress, nearestCity, subtotal, deliveryMethod) => {
  const shopLat = parseFloat(process.env.SHOP_LATITUDE) || 7.6239;
  const shopLng = parseFloat(process.env.SHOP_LONGITUDE) || 80.2433;
  const apiKey = process.env.OPENROUTESERVICE_API_KEY;

  const cityKey = nearestCity?.toLowerCase().trim();
  const cityData = NEAREST_CITIES[cityKey] || { lat: 7.6239, lng: 80.2433, name: nearestCity || 'Wariyapola' };

  let customerLat = null;
  let customerLng = null;
  let placeIdResolved = null;
  let calculationType = 'NEAREST_CITY_ESTIMATE';
  let formattedAddressResolved = '';

  if (apiKey) {
    try {
      const searchQuery = `${streetAddress}, ${nearestCity}, Sri Lanka`;
      const geocodeUrl = `https://api.openrouteservice.org/geocode/search?api_key=${apiKey}&text=${encodeURIComponent(searchQuery)}&boundary.country=LK&size=1`;
      const geocodeRes = await axios.get(geocodeUrl, { timeout: 4000 });

      if (geocodeRes.data && geocodeRes.data.features && geocodeRes.data.features.length > 0) {
        const result = geocodeRes.data.features[0];
        const layer = result.properties.layer;
        const isBroad = ['locality', 'county', 'macrocounty', 'region', 'macroregion', 'country', 'coarse', 'localadmin'].includes(layer);

        if (!isBroad) {
          customerLat = result.geometry.coordinates[1];
          customerLng = result.geometry.coordinates[0];
          placeIdResolved = result.properties.id || `ors-${result.properties.gid}`;
          calculationType = 'EXACT_LOCATION';
          formattedAddressResolved = result.properties.label;
        }
      }
    } catch (err) {
      console.warn("⚠️ Geocoding failed:", err.message);
    }
  }

  if (!customerLat || !customerLng) {
    let cityGeocoded = false;
    if (apiKey) {
      try {
        const cityGeocodeUrl = `https://api.openrouteservice.org/geocode/search?api_key=${apiKey}&text=${encodeURIComponent(nearestCity + ", Sri Lanka")}&boundary.country=LK&size=1`;
        const cityGeocodeRes = await axios.get(cityGeocodeUrl, { timeout: 4000 });
        if (cityGeocodeRes.data && cityGeocodeRes.data.features && cityGeocodeRes.data.features.length > 0) {
          const cityResult = cityGeocodeRes.data.features[0];
          customerLat = cityResult.geometry.coordinates[1];
          customerLng = cityResult.geometry.coordinates[0];
          placeIdResolved = cityResult.properties.id || `ors-${cityResult.properties.gid}`;
          calculationType = 'NEAREST_CITY_ESTIMATE';
          formattedAddressResolved = `${cityResult.properties.label} (Estimated)`;
          cityGeocoded = true;
        }
      } catch (cityErr) {
        console.warn("⚠️ Geocoding nearest city failed:", cityErr.message);
      }
    }

    if (!cityGeocoded) {
      customerLat = cityData.lat;
      customerLng = cityData.lng;
      placeIdResolved = `local-fallback-${cityKey}`;
      calculationType = 'NEAREST_CITY_ESTIMATE';
      formattedAddressResolved = `${cityData.name}, Sri Lanka (Estimated)`;
    }
  }

  let distanceKm = null;
  let durationText = "N/A";
  let routeCoordinates = [];

  if (apiKey && customerLat && customerLng) {
    try {
      const directionsUrl = 'https://api.openrouteservice.org/v2/directions/driving-car/geojson';
      const body = {
        coordinates: [
          [shopLng, shopLat],
          [customerLng, customerLat]
        ]
      };
      const response = await axios.post(directionsUrl, body, {
        headers: {
          'Authorization': apiKey,
          'Content-Type': 'application/json'
        },
        timeout: 5000
      });

      if (response.data && response.data.features && response.data.features.length > 0) {
        const feature = response.data.features[0];
        const summary = feature.properties.summary;
        distanceKm = summary.distance / 1000;

        const sec = summary.duration;
        const hrs = Math.floor(sec / 3600);
        const mins = Math.floor((sec % 3600) / 60);
        durationText = hrs > 0 ? `${hrs} hrs ${mins} mins` : `${mins} mins`;

        if (feature.geometry && feature.geometry.coordinates) {
          routeCoordinates = feature.geometry.coordinates.map(coord => [coord[1], coord[0]]);
        }
      }
    } catch (err) {
      console.warn("⚠️ Routes API failed:", err.message);
    }
  }

  if (distanceKm === null) {
    const straight = haversineDistance(shopLat, shopLng, customerLat, customerLng);
    distanceKm = straight * 1.3;
    routeCoordinates = [[shopLat, shopLng], [customerLat, customerLng]];
    const estSpeedKph = 45;
    const sec = Math.round((distanceKm / estSpeedKph) * 3600);
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    durationText = hrs > 0 ? `${hrs} hrs ${mins} mins` : `${mins} mins`;
  }

  let selectedZone = DELIVERY_CONFIG.zones[DELIVERY_CONFIG.zones.length - 1];
  for (const zone of DELIVERY_CONFIG.zones) {
    if (distanceKm <= zone.maxDistance) {
      selectedZone = zone;
      break;
    }
  }

  const threshold = parseFloat(process.env.HIGH_VALUE_THRESHOLD) || DELIVERY_CONFIG.highValueThreshold;
  const isHighValue = subtotal >= threshold;
  const isExpress = deliveryMethod?.toLowerCase() === 'express';

  let deliveryFee = selectedZone.fee;
  if (isExpress) {
    deliveryFee += parseFloat(process.env.EXPRESS_SURCHARGE) || DELIVERY_CONFIG.expressSurcharge;
  }

  let minDays = selectedZone.minDays;
  let maxDays = selectedZone.maxDays;
  if (isExpress) {
    minDays = Math.max(1, minDays - 1);
    maxDays = Math.max(1, maxDays - 1);
  }

  let priority = 'Normal';
  if (isExpress && isHighValue) priority = 'Highest';
  else if (isExpress) priority = 'High';

  const today = new Date();
  const getFormattedRange = (minD, maxD) => {
    const minDate = new Date(today);
    minDate.setDate(today.getDate() + minD);
    const maxDate = new Date(today);
    maxDate.setDate(today.getDate() + maxD);
    const dateOptions = { month: 'short', day: 'numeric', year: 'numeric' };
    return `${minDate.toLocaleDateString('en-US', dateOptions)} - ${maxDate.toLocaleDateString('en-US', dateOptions)}`;
  };

  const standardRange = getFormattedRange(selectedZone.minDays, selectedZone.maxDays);
  const expressMinDays = Math.max(1, selectedZone.minDays - 1);
  const expressMaxDays = Math.max(1, selectedZone.maxDays - 1);
  const expressRange = getFormattedRange(expressMinDays, expressMaxDays);

  return {
    shopLocation: { lat: shopLat, lng: shopLng },
    customerLocation: { lat: customerLat, lng: customerLng },
    distance: parseFloat(distanceKm.toFixed(2)),
    zone: selectedZone.name,
    standardFee: selectedZone.fee,
    standardDays: `${selectedZone.minDays}-${selectedZone.maxDays} business days`,
    standardRange,
    isExpressAvailable: true,
    expressFee: selectedZone.fee + (parseFloat(process.env.EXPRESS_SURCHARGE) || DELIVERY_CONFIG.expressSurcharge),
    expressDays: `${expressMinDays}-${expressMaxDays} business days`,
    expressRange,
    isHighValue,
    routeCoordinates,
    durationText,
    calculationType,
    formattedAddress: formattedAddressResolved,
    placeId: placeIdResolved,
    fee: deliveryFee,
    minDays,
    maxDays,
    priority,
    isExpress
  };
};

// 1. OpenRouteService Autocomplete Endpoint
const autocompleteDeliveryLocation = async (req, res) => {
  try {
    const { input } = req.query;
    if (!input) return res.json([]);

    const apiKey = process.env.OPENROUTESERVICE_API_KEY;
    if (!apiKey) {
      // Mock Autocomplete Suggestion Simulator for testing
      const mockLocations = [
        { description: "Kandy, Sri Lanka", placeId: "mock-place-kandy" },
        { description: "Colombo 05, Colombo, Sri Lanka", placeId: "mock-place-colombo05" },
        { description: "Kegalle, Sri Lanka", placeId: "mock-place-kegalle" },
        { description: "Matale, Sri Lanka", placeId: "mock-place-matale" },
        { description: "Nuwara Eliya, Sri Lanka", placeId: "mock-place-nuwaraeliya" },
        { description: "Kurunegala, Sri Lanka", placeId: "mock-place-kurunegala" },
        { description: "Wariyapola, Kurunegala, Sri Lanka", placeId: "mock-place-wariyapola" },
        { description: "Galle, Sri Lanka", placeId: "mock-place-galle" },
        { description: "Jaffna, Sri Lanka", placeId: "mock-place-jaffna" },
        { description: "Matara, Sri Lanka", placeId: "mock-place-matara" },
        { description: "Badulla, Sri Lanka", placeId: "mock-place-badulla" },
        { description: "Trincomalee, Sri Lanka", placeId: "mock-place-trincomalee" },
        { description: "Batticaloa, Sri Lanka", placeId: "mock-place-batticaloa" }
      ];
      const filtered = mockLocations.filter(loc =>
        loc.description.toLowerCase().includes(input.toLowerCase())
      );
      return res.json(filtered);
    }

    const response = await axios.get(
      `https://api.openrouteservice.org/geocode/autocomplete?api_key=${apiKey}&text=${encodeURIComponent(input)}&boundary.country=LK`
    );

    if (response.data && response.data.features) {
      const suggestions = response.data.features.map(f => ({
        description: f.properties.label,
        placeId: f.properties.id || `ors-${f.properties.gid}`
      }));
      return res.json(suggestions);
    }

    res.json([]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// 2. OpenRouteService Place Details Endpoint
const getPlaceDetails = async (req, res) => {
  try {
    const { placeId } = req.query;
    if (!placeId) return res.status(400).json({ error: "placeId is required" });

    const apiKey = process.env.OPENROUTESERVICE_API_KEY;
    if (!apiKey || placeId.startsWith("mock-") || placeId.startsWith("local-")) {
      const mockDetails = {
        'mock-place-kandy': { lat: 7.2906, lng: 80.6337, address: "Kandy, Sri Lanka" },
        'mock-place-colombo05': { lat: 6.8974, lng: 79.8778, address: "Colombo 05, Colombo, Sri Lanka" },
        'mock-place-kegalle': { lat: 7.2513, lng: 80.3464, address: "Kegalle, Sri Lanka" },
        'mock-place-matale': { lat: 7.4675, lng: 80.6234, address: "Matale, Sri Lanka" },
        'mock-place-nuwaraeliya': { lat: 6.9497, lng: 80.7891, address: "Nuwara Eliya, Sri Lanka" },
        'mock-place-kurunegala': { lat: 7.4863, lng: 80.3647, address: "Kurunegala, Sri Lanka" },
        'mock-place-wariyapola': { lat: 7.6239, lng: 80.2433, address: "Wariyapola, Kurunegala, Sri Lanka" },
        'mock-place-galle': { lat: 6.0535, lng: 80.2117, address: "Galle, Sri Lanka" },
        'mock-place-jaffna': { lat: 9.6615, lng: 80.0255, address: "Jaffna, Sri Lanka" },
        'mock-place-matara': { lat: 5.9549, lng: 80.5550, address: "Matara, Sri Lanka" },
        'mock-place-badulla': { lat: 6.9934, lng: 81.0550, address: "Badulla, Sri Lanka" },
        'mock-place-trincomalee': { lat: 8.5711, lng: 81.2335, address: "Trincomalee, Sri Lanka" },
        'mock-place-batticaloa': { lat: 7.7170, lng: 81.7000, address: "Batticaloa, Sri Lanka" }
      };

      const resolved = mockDetails[placeId] || { lat: 7.6239, lng: 80.2433, address: "Wariyapola, Kurunegala, Sri Lanka" };
      return res.json({
        latitude: resolved.lat,
        longitude: resolved.lng,
        formattedAddress: resolved.address
      });
    }

    const response = await axios.get(
      `https://api.openrouteservice.org/geocode/place?api_key=${apiKey}&ids=${placeId}`
    );

    if (response.data && response.data.features && response.data.features.length > 0) {
      const result = response.data.features[0];
      return res.json({
        latitude: result.geometry.coordinates[1],
        longitude: result.geometry.coordinates[0],
        formattedAddress: result.properties.label
      });
    }

    res.status(404).json({ error: "Place details not found." });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// 3. Main Delivery calculation endpoint using address + nearest city geocoder
const calculateDelivery = async (req, res) => {
  try {
    const { streetAddress, nearestCity, subtotal, deliveryMethod } = req.body;
    if (!streetAddress || !nearestCity) {
      return res.status(400).json({ error: "streetAddress and nearestCity are required." });
    }

    const calcs = await getDeliveryCalculationsInternal(streetAddress, nearestCity, parseFloat(subtotal) || 0, deliveryMethod || 'standard');
    res.json(calcs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  assignDelivery,
  updateDeliveryStatus,
  getDeliveries,
  getDeliveryByOrderId,
  autocompleteDeliveryLocation,
  getPlaceDetails,
  calculateDelivery,
  getDeliveryCalculationsInternal,
};
