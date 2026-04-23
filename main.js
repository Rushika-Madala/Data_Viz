//to do
// fix the legend position

import { showSankeyView } from "./sankey.js";
import { showNoDataMessage } from "./sankey.js";

let mergedData = [];

d3.csv("spending_medals_merged.csv").then(data => {
    data.forEach(d => {
        d.spending_gdp = +d.spending_gdp;
        d.Gold = +d.Gold;
        d.Silver = +d.Silver;
        d.Bronze = +d.Bronze;
    });

    mergedData = data;
});

//Globe definitions
const width = 800;
const height = 800;

const svg = d3.select("#globe");


svg.append("defs")
    .append("pattern")
    .attr("id", "diagonalhatch")
    .attr("patternUnits", "userSpaceOnUse")
    .attr("width", 6)
    .attr("height", 6)
    .append("path")
    .attr("d", "M0,0 l6,6")
    .attr("stroke","#999")
    .attr("stroke-width", 0.4)
;

// Orthographic projection (globe)
const projection = d3.geoOrthographic()
    .scale(350)
    .translate([width / 2, height / 2])
    .clipAngle(90);

const path = d3.geoPath().projection(projection);

// Draw ocean
const sphere = svg.append("path")
    .datum({ type: "Sphere" })
    .attr("class", "sphere")
    .attr("d", path);

// Container for countries
const g = svg.append("g");


//Mapping for relevant countries as topojson uses ISO 3166 but the dataset weighted efficiency has ISO 2 codes
const isoMap = {
        32: "AR",   // Argentina
        36: "AU",   // Australia
        40: "AT",   // Austria
        44: "BS",   // Bahamas
        56: "BE",   // Belgium
        76: "BR",   // Brazil
        100: "BG",  // Bulgaria
        854: "BF",  // Burkina Faso
        124: "CA",  // Canada
        152: "CL",  // Chile
        188: "CR",  // Costa Rica
        196: "CY",  // Cyprus
        203: "CZ",  // Czech Republic
        208: "DK",  // Denmark
        214: "DO",  // Dominican Republic
        218: "EC",  // Ecuador
        246: "FI",  // Finland
        250: "FR",  // France
        268: "GE",  // Georgia
        276: "DE",  // Germany
        826: "GB",  // Great Britain (UK)
        300: "GR",  // Greece
        320: "GT",  // Guatemala
        344: "HK",  // Hong Kong
        348: "HU",  // Hungary
        352: "IS",  // Iceland
        372: "IE",  // Ireland
        376: "IL",  // Israel
        380: "IT",  // Italy
        392: "JP",  // Japan
        400: "JO",  // Jordan
        404: "KE",  // Kenya
        417: "KG",  // Kyrgyzstan
        442: "LU",  // Luxembourg
        480: "MU",  // Mauritius
        496: "MN",  // Mongolia
        528: "NL",  // Netherlands
        578: "NO",  // Norway
        591: "PA",  // Panama
        608: "PH",  // Philippines
        616: "PL",  // Poland
        620: "PT",  // Portugal
        498: "MD",  // Moldova
        642: "RO",  // Romania
        643: "RU",  // Russia
        882: "WS",  // Samoa
        702: "SG",  // Singapore
        703: "SK",  // Slovakia
        710: "ZA",  // South Africa
        724: "ES",  // Spain
        752: "SE",  // Sweden
        756: "CH",  // Switzerland
        764: "TH",  // Thailand
        780: "TT",  // Trinidad and Tobago
        792: "TR",  // Turkey
        800: "UG",  // Uganda
        804: "UA",  // Ukraine
        784: "AE",  // UAE
        894: "ZM"   // Zambia
}
//load the efficiency dataset
d3.csv("weighted_efficiency_log_normalized.csv").then(data => {
    // Lookup logic for medal efficiency calculated from dataset
    const efficiencyMap = new Map();

    data.forEach(d => {
        efficiencyMap.set(d.country_code, +d.efficiency_norm)
    });



// Load world data
    d3.json("https://unpkg.com/world-atlas@2/countries-110m.json").then(world => {

        const countries = topojson.feature(world, world.objects.countries).features;

        //defining the chloropleth colour scale
        const colorScale = d3.scaleSequential()
            .domain(d3.extent(data, d => +d.efficiency_norm))
            .interpolator(t => d3.interpolateBuPu(0.3 + 0.7 * t));

        // Draw countries
        g.selectAll("path")
            .data(countries)
            .enter()
            .append("path")
            .attr("class", "country")
            .attr("d", path)
            .attr("fill", d=>{
                const iso2 = isoMap[+d.id]; // converting numeric to ISO 2
                const value = efficiencyMap.get(iso2)// converting ISO 2 to efficiency mapping;
                console.log(d.id, isoMap[+d.id], efficiencyMap.get(isoMap[+d.id]));

                if(!iso2 || value == null){
                    return "url(#diagonalhatch)";
                }

                return colorScale(value);

            })
            .attr("stroke", "#333")
            .on("click", (event, d) => {
                event.stopPropagation();

                const iso2 = isoMap[+d.id];

                if (!iso2) {
                    showNoDataMessage({ svg });
                    return;
                }

                if (!mergedData || mergedData.length === 0) {
                    showNoDataMessage({ svg });
                    return;
                }

                const hasData = mergedData.some(
                    m => m.country_code?.trim().toUpperCase() === iso2
                );

                if (!hasData) {
                    console.log("No data")
                    showNoDataMessage({ svg });
                    return;
                }

                showSankeyView({
                    feature: d,
                    iso2,
                    mergedData,
                    svg,
                    width,
                    height
                });
            });

        //legend definition
        const legendWidth = 300;
        const legendHeight = 20;
        const padding = 10;

        const legendBoxWidth = legendWidth +260;
        const legendBoxHeight = 80;

        const legendX = width - legendBoxWidth - padding;
        const legendY = height - legendBoxHeight - padding;

        svg.append("rect")
            .attr("x", legendX )
            .attr("y", legendY )
            .attr("width", legendWidth)
            .attr("height", legendBoxHeight)
            .attr("fill", "#111")
            .attr("opacity", 0.85)
            .attr("rx", 6);

        const legend = svg.append("g")
            .attr("transform", `translate(${legendX + 15}, ${legendY + 40})`);

        //gradient definition
        const defs = svg.select("defs");
        const linearGradient = defs.append("linearGradient")
            .attr("id", "legend-gradient");

        const [min,max] = colorScale.domain();
        linearGradient.selectAll("stop")
            .data(d3.range(0,1.01,0.1))
            .enter()
            .append("stop")
            .attr("offset", d => `${d * 100}%`)
            .attr("stop-color", d => colorScale(min + d * (max - min)));

        //drawing the gradient bar
        legend.append("rect")
            .attr("width", legendWidth)
            .attr("height", legendHeight)
            .attr("fill","url(#legend-gradient)");

        //scale definition for axis
        const legendScale = d3.scaleLinear()
            .domain([min,max])
            .range([0, legendWidth]);

        // Axis
        legend.append("g")
            .attr("transform", `translate(0, ${legendHeight +6})`)
            .call(d3.axisBottom(legendScale).ticks(5))
            .call(g => g.selectAll("text").attr("fill", "white"))
            .call(g => g.selectAll("line").attr("stroke", "white"))
            .call(g => g.selectAll("path").attr("stroke", "white"));

        // Title
        legend.append("text")
            .attr("x", 0)
            .attr("y", -10)
            .attr("fill", "white")
            .text("Bang for your Buck Factor");

        // No data legend
        const noDataLegend = legend.append("g")
            .attr("transform", `translate(${legendWidth + 30}, 0)`);


        noDataLegend.append("rect")
        .attr("width", 20)
            .attr("height", legendHeight)
            .attr("fill", "url(#diagonalhatch)")
            .attr("stroke", "#aaa");

        noDataLegend.append("text")
        .attr("x", 30)
        .attr("y", legendHeight - 2)
        .attr("fill", "white")
        .text("No Government Spending Data");



        // Render function (clean redraw)
        function render() {
            g.selectAll("path").attr("d", path);
            sphere.attr("d", path);
        }

        // Drag interaction
        let lastPos;

        svg.call(
            d3.drag()
                .on("start", (event) => {
                    lastPos = [event.x, event.y];
                })
                .on("drag", (event) => {
                    const dx = event.x - lastPos[0];
                    const dy = event.y - lastPos[1];

                    const rotate = projection.rotate();

                    projection.rotate([
                        rotate[0] + dx * 0.5,
                        rotate[1] - dy * 0.5
                    ]);

                    render();

                    lastPos = [event.x, event.y];
                })
        );

    });
});


