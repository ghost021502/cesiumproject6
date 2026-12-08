
// Project 6 - Flight Tracker
// Student: Irvin Luna
// Intro to Web Development

async function init() {

    // Cesium ion credentials
    Cesium.Ion.defaultAccessToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJub25jZSI6IjNVaWdYbUdKOVQ0bTFuajAiLCJqdGkiOiJkZTRkYWE3Ny0wMWNiLTQ1MTItYWRmZi1kYzlkZjU5NjI4OWQiLCJpZCI6NTUyNDY2LCJzdWIiOiJnaG9zdDAyMTUwMiIsImlzcyI6Imh0dHBzOi8vYXBpLmNlc2l1bS5jb20iLCJhdWQiOiJnaG9zdDAyMTUwMl9kZWZhdWx0IiwiaWF0IjoxNzk2NzQwNjM3fQ.NiCH1DzOblGvyFpMCGkOJ8yFog7s5A3ESs7796EpLU0';

    const airplaneAssetId = 6248434;

    // Initialize the 3D globe
    const viewer = new Cesium.Viewer('cesiumContainer', {
        terrain: Cesium.Terrain.fromWorldTerrain(),
        timeline: true,
        animation: true
    });

    // Load 3D buildings
    const buildingTileset =
        await Cesium.createOsmBuildingsAsync();

    viewer.scene.primitives.add(buildingTileset);

    // Configure the flight timeline
    const timeStepInSeconds = 30;

    const totalSeconds =
        timeStepInSeconds * (flightData.length - 1);

    const start = Cesium.JulianDate.fromIso8601(
        "2020-03-09T23:10:00Z"
    );

    const stop = Cesium.JulianDate.addSeconds(
        start,
        totalSeconds,
        new Cesium.JulianDate()
    );

    viewer.clock.startTime = start.clone();
    viewer.clock.stopTime = stop.clone();
    viewer.clock.currentTime = start.clone();

    viewer.clock.clockRange = Cesium.ClockRange.LOOP_STOP;

    // Play the flight 100 times faster
    viewer.clock.multiplier = 100;

    viewer.timeline.zoomTo(start, stop);

    // Store aircraft positions and timestamps
    const positionProperty =
        new Cesium.SampledPositionProperty();

    const flightPositions = [];

    // Process the recorded radar data
    for (let i = 0; i < flightData.length; i++) {

        const dataPoint = flightData[i];

        const time = Cesium.JulianDate.addSeconds(
            start,
            i * timeStepInSeconds,
            new Cesium.JulianDate()
        );

        const position = Cesium.Cartesian3.fromDegrees(
            dataPoint.longitude,
            dataPoint.latitude,
            dataPoint.height
        );

        positionProperty.addSample(time, position);

        flightPositions.push(position);

        // Display recorded radar points
        viewer.entities.add({
            name: "Radar Point " + (i + 1),

            description: `
                Longitude: ${dataPoint.longitude}<br>
                Latitude: ${dataPoint.latitude}<br>
                Height: ${dataPoint.height} meters
            `,

            position: position,

            point: {
                pixelSize: 5,
                color: Cesium.Color.RED
            }
        });
    }

    // Display the complete flight route
    const flightPath = viewer.entities.add({
        name: "Complete Flight Path",

        polyline: {
            positions: flightPositions,
            width: 3,
            material: Cesium.Color.RED,
            arcType: Cesium.ArcType.GEODESIC
        }
    });

    // Load the 3D airplane model
    const airplaneUri =
        await Cesium.IonResource.fromAssetId(
            airplaneAssetId
        );

    // Create the animated aircraft
    const airplaneEntity = viewer.entities.add({

        name: "San Francisco to Copenhagen",

        availability: new Cesium.TimeIntervalCollection([
            new Cesium.TimeInterval({
                start: start,
                stop: stop
            })
        ]),

        position: positionProperty,

        model: {
            uri: airplaneUri,
            minimumPixelSize: 64
        },

        // Rotate the airplane according to its movement
        orientation: new Cesium.VelocityOrientationProperty(
            positionProperty
        ),

        // Camera viewing distance
        viewFrom: new Cesium.Cartesian3(-300, -300, 150),

        // Display the aircraft's traveled path
        path: {
            width: 3,
            material: Cesium.Color.YELLOW,
            leadTime: 0,
            trailTime: 600
        }
    });

    // Automatically follow the airplane
    viewer.trackedEntity = airplaneEntity;

    // Start the animation
    viewer.clock.shouldAnimate = true;

    // Keyboard controls
    document.addEventListener("keydown", function(event) {

        // F - Follow airplane
        if (event.key.toLowerCase() === "f") {
            viewer.trackedEntity = airplaneEntity;
        }

        // G - Display complete flight route
        if (event.key.toLowerCase() === "g") {
            viewer.trackedEntity = undefined;
            viewer.flyTo(flightPath);
        }

        // R - Restart flight
        if (event.key.toLowerCase() === "r") {
            viewer.clock.currentTime = start.clone();
            viewer.trackedEntity = airplaneEntity;
            viewer.clock.shouldAnimate = true;
        }
    });

    console.log("Radar positions loaded:", flightData.length);
    console.log("Flight tracker initialized.");
}

// Start application
init().catch(console.error);
