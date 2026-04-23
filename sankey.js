
//ISO codes to name mapping
const countryNames = {
    AR: "Argentina",
    AU: "Australia",
    AT: "Austria",
    BS: "Bahamas",
    BE: "Belgium",
    BR: "Brazil",
    BG: "Bulgaria",
    BF: "Burkina Faso",
    CA: "Canada",
    CL: "Chile",
    CR: "Costa Rica",
    CY: "Cyprus",
    CZ: "Czech Republic",
    DK: "Denmark",
    DO: "Dominican Republic",
    EC: "Ecuador",
    FI: "Finland",
    FR: "France",
    GE: "Georgia",
    DE: "Germany",
    GB: "United Kingdom",
    GR: "Greece",
    GT: "Guatemala",
    HK: "Hong Kong",
    HU: "Hungary",
    IS: "Iceland",
    IE: "Ireland",
    IL: "Israel",
    IT: "Italy",
    JP: "Japan",
    JO: "Jordan",
    KE: "Kenya",
    KG: "Kyrgyzstan",
    LU: "Luxembourg",
    MU: "Mauritius",
    MN: "Mongolia",
    NL: "Netherlands",
    NO: "Norway",
    PA: "Panama",
    PH: "Philippines",
    PL: "Poland",
    PT: "Portugal",
    MD: "Moldova",
    RO: "Romania",
    RU: "Russia",
    WS: "Samoa",
    SG: "Singapore",
    SK: "Slovakia",
    ZA: "South Africa",
    ES: "Spain",
    SE: "Sweden",
    CH: "Switzerland",
    TH: "Thailand",
    TT: "Trinidad and Tobago",
    TR: "Turkey",
    UG: "Uganda",
    UA: "Ukraine",
    AE: "United Arab Emirates",
    ZM: "Zambia"
};

//function that builds the data for sankey
 export function buildSankeyData(mergedData, iso2){
    const countryData = mergedData.filter(d => d.country_code === iso2);
    if(countryData.length === 0) return null;

    const sectors = [...new Set(countryData.map(d =>d.SECTOR_GROUP))];
    const medals = ["Gold","Silver", "Bronze"];

     const nodes = [
         ...sectors.map(s => ({ name: s })),
         { name: "Country" },
         ...medals.map(m => ({ name: m }))
     ];

     const links = [];
     const countryIndex = sectors.length;
    //normalise the scale of both the spending and medals so that the sankey bands look proportional
     const totalSpending = d3.sum(countryData, d => d.spending_gdp);

     const medalData = countryData[0];
     const totalMedals = medalData.Gold + medalData.Silver + medalData.Bronze;
    //gnerate the mapping fro the spending to the country
     countryData.forEach(d => {
         links.push({
             source: sectors.indexOf(d.SECTOR_GROUP),
             target: countryIndex,
             value: (d.spending_gdp / totalSpending) * 100, // scaled
             type: "sector",
             name: d.SECTOR_GROUP
         });
     });

     //mapping the country to medals
     medals.forEach((m, i) => {
         links.push({
             source: countryIndex,
             target: countryIndex + 1 + i,
             value: (medalData[m] / totalMedals) * 100, // scaled
             type: "medal",
             name: m
         });
     });


     return { nodes, links };

 }


 //function to actually show the sankey view
export function showSankeyView({feature, iso2, mergedData, svg, width, height}){
    //log
    console.log("SVG:", svg);
    //hide the globe
    svg.style("display", "none");

    const overlay = d3.select("#overlay")
        .style("display", "block")
        .html("");

    const sankeySvg = overlay.append("svg")
        .attr("width", width)
        .attr("height", height)
        .style("background", "#111")
        .style("opacity", 0)
        .style("transform", "scale(0.95)");
    //build the sankey data
    const sankeyData = buildSankeyData(mergedData, iso2);


    //Colour scheme for sankey
    const sectorColor = d3.scaleOrdinal(d3.schemeSet2);

    const medalColor = {
        Gold: "#FFD700",
        Silver: "#C0C0C0",
        Bronze: "#CD7F32"
    };
    //center box dims
    const boxWidth = 220;
    const boxHeight = 220;
    const centerX = width / 2 - boxWidth / 2;
    const centerY = height / 2 - boxHeight / 2;
    const sankeyHeight = boxHeight; // match box
    const sankeyTop = centerY;
    const sankeyBottom = centerY + sankeyHeight;

    //layout for sankey diagram
    const marginX = 180; // controls how far flows sit from center

    const sankey = d3.sankey()
        .nodeWidth(20)
        .nodePadding(70)
        .nodeAlign(d3.sankeyCenter)
        .extent([
            [marginX, sankeyTop],
            [width - marginX, sankeyBottom]
        ])

    const graph = sankey({
        nodes: sankeyData.nodes.map(d => ({ ...d })),
        links: sankeyData.links.map(d => ({ ...d }))
    });

    //scaling the width of sankey bands to match the box defined
    const totalFlow = d3.sum(
        graph.links.filter(d => d.target.name === "Country"),
        d => d.value
    );

    const desiredThickness = boxHeight; // SAME as boxHeight

    const scaleFactor = desiredThickness / totalFlow;

    //sankey animation
    sankeySvg
        .transition()
        .duration(600)
        .ease(d3.easeCubicOut)
        .style("opacity", 1)
        .style("transform", "scale(1)");
    //tooltip for hover event on sub category
    const tooltip = d3.select("body")
        .append("div")
        .style("position", "absolute")
        .style("background", "#222")
        .style("color", "#fff")
        .style("padding", "8px 12px")
        .style("border-radius", "6px")
        .style("font-size", "14px")
        .style("pointer-events", "none")
        .style("opacity", 0);
    // draw links
    sankeySvg.append("g")
        .selectAll("path")
        .data(graph.links)
        .enter()
        .append("path")
        .attr("d", d3.sankeyLinkHorizontal())
        .attr("fill", "none")
        .attr("stroke", d => {
            if (d.target.name === "Country") {
                return sectorColor(d.name);
            } else {
                return medalColor[d.name];
            }
        })
        .attr("stroke-width", d => Math.max(2, d.width * scaleFactor))
        .attr("stroke-linecap", "butt")
        .attr("opacity", 0.85)

        .on("mouseover", function(event, d) {
                d3.select(this).attr("opacity", 1);

                let text;
                if (d.type === "sector") {
                    text = `${d.value.toFixed(2)}% of total spending`;
                } else {
                    text = ` ${d.value.toFixed(2)}% of medals won`;
                }

                tooltip
                    .style("opacity", 1)
                    .html(text);
            })
        .on("mousemove", function(event) {
                    tooltip
                        .style("left", (event.pageX + 10) + "px")
                        .style("top", (event.pageY + 10) + "px");
                })
        .on("mouseout", function() {
                    d3.select(this).attr("opacity", 0.85);

                    tooltip.style("opacity", 0);
        });
    //hide nodes
    sankeySvg.append("g")
        .selectAll("rect")
        .data(graph.nodes)
        .enter()
        .append("rect")
        .attr("x", d => d.x0)
        .attr("y", d => d.y0)
        .attr("width", d => d.x1 - d.x0)
        .attr("height", d => d.y1 - d.y0)
        .attr("fill", "none");

    //left labels ie sectors of spending

    sankeySvg.append("g")
        .selectAll("text")
        .data(graph.nodes.filter(d =>
            d.x0 < width / 2 - 50 && d.name !== "Country"
        ))
        .enter()
        .append("text")
        .attr("x", d => d.x0 - 10)
        .attr("y", d => (d.y0 + d.y1) / 2)
        .attr("dy", "0.35em")
        .attr("text-anchor", "end")
        .attr("fill", d => sectorColor(d.name))
        .style("font-size", "20px")
        .text(d => d.name);

    //right labels for medals
    sankeySvg.append("g")
        .selectAll("text")
        .data(graph.nodes.filter(d =>
            d.x1 > width / 2 + 50
        ))
        .enter()
        .append("text")
        .attr("x", d => d.x1 + 10)
        .attr("y", d => (d.y0 + d.y1) / 2)
        .attr("dy", "0.35em")
        .attr("text-anchor", "start")
        .attr("fill", d => medalColor[d.name])
        .style("font-size", "20px")
        .text(d => d.name);

    //create the center box to cover the country

    sankeySvg.append("rect")
        .attr("x", centerX)
        .attr("y", centerY)
        .attr("width", boxWidth)
        .attr("height", boxHeight)
        .attr("rx", 20)
        .attr("fill", "#111")
        .attr("stroke", "#aaa");
    //draw the country inside box
    const projectionCenter = d3.geoMercator()
        .fitSize([boxWidth - 40, boxHeight - 40], feature);

    const pathCenter = d3.geoPath().projection(projectionCenter);

    sankeySvg.append("g")
        .attr("transform", `translate(${centerX + 20}, ${centerY + 20})`)
        .append("path")
        .datum(feature)
        .attr("d", pathCenter)
        .attr("fill", "#444")
        .attr("stroke", "white")
        .attr("stroke-width", 1.2);
    //labels
    sankeySvg.append("text")
        .attr("x", centerX + boxWidth / 2)
        .attr("y", centerY - 10)
        .attr("text-anchor", "middle")
        .attr("fill", "white")
        .style("font-size", "20px")
        .text(countryNames[iso2] || iso2);

    // LEFT TITLE (Spending)
    const leftTitle = sankeySvg.append("text")
        .attr("x", marginX - 20)
        .attr("y", centerY - 60)
        .attr("text-anchor", "end")
        .attr("fill", "white")
        .style("font-size", "16px");

    leftTitle.append("tspan")
        .attr("x", marginX - 20)
        .attr("dy", "0em")
        .text("Government Spending");

    leftTitle.append("tspan")
        .attr("x", marginX - 20)
        .attr("dy", "1.2em")
        .text("on Sports & Recreation");

    leftTitle.append("tspan")
        .attr("x", marginX - 20)
        .attr("dy", "1.2em")
        .text("(% of GDP)");
    

// RIGHT TITLE (Medals)
    sankeySvg.append("text")
        .attr("x", width - 100) // slightly inside right margin
        .attr("y", centerY - 40)
        .attr("text-anchor", "middle")
        .attr("fill", "white")
        .style("font-size", "18px")
        .style("font-weight", "bold")
        .text("Olympic Medals Won");

    //when clicked outside the sankey return to globe
    overlay.on("click", () => {
        overlay.style("display", "none");
        svg.style("display", "block");
    });

}


//function to handle when country with no data is clicked on
export function showNoDataMessage({ svg }) {
    console.log("NO DATA FUNCTION CALLED");
     svg.style("display", "none");

    const overlay = d3.select("#overlay");

    overlay
        .style("display", "flex")
        .style("position", "fixed")
        .style("top", "0")
        .style("left", "0")
        .style("width", "100vw")
        .style("height", "100vh")
        .style("justify-content", "center")
        .style("align-items", "center")
        .style("background", "rgba(0,0,0,0.85)")
        .style("z-index", "9999")
        .html("");

    overlay.append("div")
        .style("color", "white")
        .style("font-size", "24px")
        .style("opacity", 0.9)
        .text("No government spending data available for this country");

    overlay.on("click", () => {
        overlay.style("display", "none");
        svg.style("display", "block");
    });
}