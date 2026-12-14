/* ===========================================================================
   COMS BC3122 Pokemon Final: Ayush Suri & Emily Ta
   =========================================================================== */

async function main() {
  // LOAD THE DATA FROM THE OUTPUT OF THE PROPROCESSING DOCUMENT
  const rows = await d3.csv("data/pokemon_w_matches.csv", d => ({
    pokedex: +d.national_number,
    gen: +d.gen,
    name: d.english_name,
    type1: d.primary_type,
    type2: d.secondary_type,
    hp: +d.hp,
    speed: +d.speed,
    attack: +d.attack,
    sp_attack: +d.sp_attack,
    defense: +d.defense,
    sp_defense: +d.sp_defense,
    matched_name: d.matched_name,
    matched_pokedex: +d.matched_national_number,
    distance: d.distance === "" ? NaN : +d.distance  
  }));
  console.log("rows:", rows.length);
  const monbyName = d3.index(rows, d => d.name)

  // SCATTERPLOT FRAME
  const width = 900;
  const height = 560;
  const margin = { top: 24, right: 24, bottom: 50, left: 56 };

  const svg = d3.select("#scatter").append("svg")
      .attr("viewBox", [0, 0, width, height]);

  // SCATTERPLOT SCALES

  // x: type (categorical scale)
  // https://d3js.org/d3-scale/band
  const x = d3.scaleBand()
      .domain(['bug', 'dragon', 'electric', 'fighting', 'fire', 'flying', 
                'ghost', 'grass', 'ground', 'ice', 'normal', 'poison',
                'psychic', 'rock', 'water', 'dark', 'steel', 'fairy'])
      .range([margin.left, width - margin.right]);

  // y: distance from closest match
  const y = d3.scaleLinear()
      .domain([0, 110])
      .range([height - margin.bottom, margin.top]);

  // ONE COLOR PER POKEMON TYPE
  // https://pokemonaaah.net/art/colordex/
  const color = d3.scaleOrdinal()
      .domain(["bug", "dragon", "electric", "fighting", "fire", "flying",
                 "ghost", "grass", "ground", "ice", "normal", "poison",
                 "psychic", "rock", "water", "steel", "dark", "fairy"])
      .range(["#94BC4A", "#6A7BAF", "#E5C531",  "#CB5F48", "#EA7A3C", "#7DA6DE",
                "#846AB6", "#71C558", "#CC9F4F", "#70CBD4", "#AAB09F", "#B468B7",
                "#E5709B", "#B2A061", "#539AE2", "#89A1B0", "#736C75", "#E397D1"]);

  // SCATTERPLOT AXES
  svg.append("g")
      .attr("class", "axis")
      .attr("transform", `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(x).ticks(18));

  svg.append("g")
      .attr("class", "axis")
      .attr("transform", `translate(${margin.left},0)`)
      .call(d3.axisLeft(y));

  // LABEL AXES

  svg.append("text")
    .attr("class", "axis-label")
    .attr("x", width - margin.right)
    .attr("y", height - 12)
    .attr("text-anchor", "end")
    .text("Primary Typing");

  svg.append("text")
    .attr("class", "axis-label")
    .attr("x", 4)
    .attr("y", 14)
    .text("Distance from Closest Match");

  // CREATE LINE AND CHANGE LABEL FOR FOR 100+ CUTOFF
  // https://stackoverflow.com/questions/21939630/d3-js-specific-tick-styling

  d3.selectAll("g.tick")
    .filter((d => d === 100))
    .select("text")
    .text("100+");
  d3.selectAll("g.tick")
    .filter((d => d > 100))
    .select("text")
    .text("");
  svg.append("line")
    .attr("x1", x('bug'))
    .attr("x2", x('fairy') + x.bandwidth())
    .attr("y1", y(100))
    .attr("y2", y(100))
    .attr("stroke", "#000000")
    .attr("stroke-width", 2.5)
    .attr("stroke-dasharray", "8 3");

  // GENERATION FLAG
  const genLabel = svg.append("text")
      .attr("class", "year-label")
      .attr("x", width - margin.right - 8)
      .attr("y", height - margin.bottom - 14)
      .attr("text-anchor", "end");

  // GROUP THAT HOLDS OUR BELOVED POKEMON

  const dots = svg.append("g")
      .attr("class", "dots");

  // ESTABLISHES SLIDER & TOOLTIP

  const slider = d3.select("#year-slider");
  const tooltip = d3.select("#tooltip");

  // ==========================================================================
  // THE BIG UPDATE FUNCTION THAT DOES EVERYTHING
  // ==========================================================================

  // INITIALIZE WITH GEN 2, THE FIRST GEN WE CAN LOOK AT VIA SCATTERPLOT

  let currentGen = 2;

  // UPDATE DOES A LOT OF THINGS
  // 1) PRIMARILY, IT UPDATES THE SCATTER PLOT WITH POKEMON FROM
  //    THE GENERATION CHOSEN VIA THE SLIDER
  // 2) IT ALSO CREATES THE TOOLTIPS FOR EACH POKEMON IN EVERY GENERATION
  //    WHICH CAN BE ACCESSED BY HOVERING
  // 3) IF A DOT ON THE SCATTERPLOT IS CLICKED, UPDATE CALLS THE DRAWING
  //    FUNCTIONS FURTHER DOWN THIS FILE TO DRAW THE AREAS OF THE SELECTED
  //    AND MATCHED POKEMON ON THE RADAR CHART. IT ALSO UPDATES THE INFORMATION
  //    ABOVE THE CHART TO MATCH WHATEVER DOT WAS CLICKED.

  function update(gen, duration) {
    // PART 1 - SLIDER UPDATES DOTS TO CURRENT GENERATION
    currentGen = gen
    slider.property("value", gen);
    const genRows = rows
    .filter(d => d.gen === gen && isNaN(d.distance) == false);
    // force simulation so dots don't overlap each other
    // https://www.chartfleau.com/tutorials/d3swarm
    // https://www.d3indepth.com/force-layout/
    // https://d3js.org/d3-force/position
    let simulation = d3.forceSimulation(genRows)
    .force("x", d3.forceX(d => x(d.type1) + x.bandwidth() / 2)
      .strength(0.2))
    .force("y", d3.forceY(d => {
        if (d.distance < 100) { return y(d.distance)} return y(105)})
      .strength(1)) 
    .force("collide", d3.forceCollide(4))
    .stop()
    simulation.tick(300);

    dots.selectAll("circle")
    .data(genRows, d => d.pokedex)
    .join("circle")
    .attr("fill", d => color(d.type1))
    .attr("cx", d => d.x)
    .attr("cy", d => d.y)
    //.attr("cx", )
    //.attr("cy", d => {
    //  if (d.distance < 100) { return y(d.distance) }
    //  return y(105); })
    .attr("r", 4)
      .text(d => d.genLabel);
    d3.select("#status")
    .text("Generation " + gen)

  // TOOLTIPS ON MOUSE HOVER
    dots.selectAll("circle")
    .on("mousemove", (event, d) => {
    tooltip
    .style("display", "block")
    .style("left", (event.pageX + 14) + "px")
    .style("top", (event.pageY + 14) + "px")
    .text("Selected: " + d.name + "\nMatched: " + d.matched_name + ", Gen" + 
    monbyName.get(d.matched_name).gen + 
    "\n Distance: " + d.distance.toFixed(2))
    })
    .on("mouseleave", () => {
    tooltip.style("display", "none");
    });

  // DRAWS BOTH PLOTS ON THE RADAR CHART UPON A DOT BEING CLICKED
    dots.selectAll("circle").on("click", (event, d) => {
      // THIS FIRST SECTION CLEARS ALL PREVIOUS DRAWINGS FROM THE RADAR CHART
      // https://stackoverflow.com/questions/16000314/replacing-d3-js-diagram-instead-of-creating-a-new-one-every-time
      // https://www.geeksforgeeks.org/javascript/d3-js-selection-remove-function/
      d3.selectAll(".shape_selected").remove()
      d3.selectAll(".shape_matched").remove()
      d3.selectAll(".indic").remove()
      d3.selectAll(".matched_label").remove()
      d3.selectAll(".selected_label").remove()
      d3.selectAll(".radar_plus").remove()
      // THE NEXT THREE LINES ARE HOW WE HAVE THE BLACK BORDER AROUND THE SELECTED DOT
      dots.selectAll("circle").classed("selected", false)
      const circle = d3.select(event.currentTarget);
      circle.classed("selected", !circle.classed("selected"));
      // MAKES TWO MINI DATASETS WITH JUST THE BASE STATS OF THE SELECTED & MATCHED POKEMON
      let plot_target = [
        { name: "hp", value: d.hp },
        { name: "attack", value: d.attack },
        { name: "sp_attack", value: d.sp_attack },
        { name: "speed", value: d.speed },
        { name: "defense", value: d.defense },
        { name: "sp_defense", value: d.sp_defense }
        ];
      let plot_match = [
        { name: "hp", value: monbyName.get(d.matched_name).hp },
        { name: "attack", value: monbyName.get(d.matched_name).attack },
        { name: "sp_attack", value: monbyName.get(d.matched_name).sp_attack },
        { name: "speed", value: monbyName.get(d.matched_name).speed },
        { name: "defense", value: monbyName.get(d.matched_name).defense },
        { name: "sp_defense", value: monbyName.get(d.matched_name).sp_defense }
      ]
      // PASSES THE MINI DATASETS INTO THE DRAWDATA FUNCTION
      drawData( plot_target, 6, 1 );
      drawData( plot_match, 6, 0);

// const width2 = 450;
//  const height2 = 560 * 2 / 3;

      // SHOW NAME, GENERATION, TYPES, AND BASE STATS FOR SELECTED AND MATCHED POKEMON
      const selectedLabel = svg2.append("text")
      .attr("class", "selected_label")
      .attr("x", 30)
      .attr("y", 75)
      .attr("text-anchor", "start")
      .text(d.name);
      const selectedGen = svg2.append("text")
      .attr("class", "radar_plus")
      .attr("x", 30)
      .attr("y", 95)
      .attr("text-anchor", "start")
      .text("Gen: " + d.gen)
      let text_blob_select = ""
      if (d.type2 != "") {
        text_blob_select = "Types: " + d.type1 + " + " + d.type2
      } else {text_blob_select = "Type: " + d.type1 };
      const selectedType = svg2.append("text")
      .attr("class", "radar_plus")
      .attr("x", 30)
      .attr("y", 110)
      .attr("text-anchor", "start")
      .text(text_blob_select)
      const select_Total = svg2.append("text")
      .attr("class", "radar_plus")
      .attr("x", 30)
      .attr("y", 125)
      .attr("text-anchor", "start")
      .text("Base Stat Total: " + (d.hp + d.attack + d.sp_attack + d.defense + d.sp_defense + d.speed))
      const matchedLabel = svg2.append("text")
      .attr("class", "matched_label")
      .attr("x", 420)
      .attr("y", 75)
      .attr("text-anchor", "end")
      .text(d.matched_name);
      const matchGen = svg2.append("text")
      .attr("class", "radar_plus")
      .attr("x", 420)
      .attr("y", 95)
      .attr("text-anchor", "end")
      .text("Gen: " + monbyName.get(d.matched_name).gen)
      let text_blob_match = ""
      if (monbyName.get(d.matched_name).type2 != "") {
        text_blob_match = "Types: " + monbyName.get(d.matched_name).type1 + " + " + monbyName.get(d.matched_name).type2
      } else {text_blob_match = "Type: " + monbyName.get(d.matched_name).type1 };
      const match_Type = svg2.append("text")
      .attr("class", "radar_plus")
      .attr("x", 420)
      .attr("y", 110)
      .attr("text-anchor", "end")
      .text(text_blob_match)
      const match_Total = svg2.append("text")
      .attr("class", "radar_plus")
      .attr("x", 420)
      .attr("y", 125)
      .attr("text-anchor", "end")
      .text("Base Stat Total: " + (monbyName.get(d.matched_name).hp + monbyName.get(d.matched_name).attack + monbyName.get(d.matched_name).sp_attack + 
      monbyName.get(d.matched_name).defense + monbyName.get(d.matched_name).sp_defense + monbyName.get(d.matched_name).speed))

    });
      
          // const matchedText = svg2.append("text")
      // .attr("class", "radar_plus")
      // .attr("x", 400)
      // .attr("y", 30)
      // .attr("text-anchor", "end")
      // .text("Gen: " + monbyName.get(d.matched_name).gen + "\nTypes: " +
      // monbyName.get(d.matched_name).primary_type + " + " + 
      // monbyName.get(d.matched_name).secondary_type)

  };
  update(2, 0);  

  // THE SLIDER ITSELF

  slider.on("input", event => {
    update(+event.target.value, 0);
    });
  
  // ==========================================================================
  // BASE OF THE RADAR PLOT AND ALL THE DRAWING FUNCTIONS FOR IT
  // BULT BY FOLLOWING THE BELOW WALKTHROUGH AND JUST APPLYING HER APPROACH
  // TO OUR DATA AND SVG STRUCTURE
  // https://irene.hashnode.dev/radar-charts-with-d3js
  // https://github.com/Irene-24/d3-radar-chart
  // ==========================================================================

  const width2 = 450; // 1/2 THE WIDTH OF SCATTER PLOT, SINCE I WANTED THIS TO TAKE UP 1/3RD OF THE SCREEN
  const height2 = 560; // SAME HEIGHT AS THE SCATTER PLOT

  // CREATES A NEW SVG - APTLY NAMED SVG2

  const svg2 = d3.select("#radar").append("svg")
      .attr("viewBox", [0, 0, width2, height2]);


  // FROM HERE I FOLLOW THE STEPS OF IRENE'S ARTICLE (LINKED ABOVE), DIRECTLY USING HER APPROACH
  // AND JUST APPLYING IT TO OUR DATA AND SVG STRUCTURE

  // DEFINES KEY VALUES, LIKE HOW MANY SIDES THE RADAR CHART SHAPE SHOULD HAVE, HOW MANY MINI GRIDS
  // WE WANT, AND HOW TO ADJUST AND ROTATE ANGLE APPROPRIATELY

  const NUM_OF_SIDES = 6,
      NUM_OF_LEVEL = 5,
      offset = Math.PI,
      polyangle = ( Math.PI * 2 ) / NUM_OF_SIDES,
      r =  0.6 * Math.min(width2, height2),
      r_0 = r / 2,
      center =
      {
          x: width2 / 2,
          y: height2 / 2
      };
  
  const g = svg2.append( "g" );


  // EACH POKEMON'S BASE STAT HAS A MAX POSSIBLE VALUE OF 255, SO THAT'S THE SCALE

  const scale = d3.scaleLinear()
    .domain( [ 0, 255 ] )
    .range( [ 0, r_0 ] );

  // CALCULATEES THE POINT A BASE STAT SHOULD GO TO

  const generatePoint = ( { length, angle } ) =>
  {
    const point =
    {
        x: center.x + ( length * Math.sin( offset - angle ) ),
        y: center.y + ( length * Math.cos( offset - angle ) )
    };
    return point;
  };
  let points = [];  const length = 100;
  for ( let vertex = 0; vertex < NUM_OF_SIDES; vertex++ ) 
  {
      const theta = vertex * polyangle;

      points.push( generatePoint( { length, angle: theta } ) );

  }

  // DRAWS THE PATH BETWEEN THOSE POINTS

  const drawPath = ( points, parent ) =>
  {
    const lineGenerator = d3.line()
        .x( d => d.x )
        .y( d => d.y );

    parent.append( "path" )
        .attr( "d", lineGenerator( points ) );
  };
  points = [...points,points[0]];

// FUNCTION THAT DRAWS THE BASE OF THE RADAR PLOT

const generateAndDrawLevels = ( levelsCount, sideCount ) =>
{

    for ( let level = 1; level <= levelsCount; level++ ) 
    {
        const hyp = ( level / levelsCount ) * r_0;

        const points = [];
        for ( let vertex = 0; vertex < sideCount; vertex++ ) 
        {
            const theta = vertex * polyangle;

            points.push( generatePoint( { length: hyp, angle: theta } ) );

        }
        const group = g.append( "g" ).attr( "class", "levels" );
        drawPath( [ ...points, points[ 0 ] ], group );
    }
}

// HELPER FUNCITON TO DRAW RADAR PLOT GRIDLINES

const generateAndDrawLines = ( sideCount ) =>
{

    const group = g.append( "g" ).attr( "class", "grid-lines" );
    for ( let vertex = 1; vertex <= sideCount; vertex++ ) 
    {
        const theta = vertex * polyangle;
        const point = generatePoint( { length: r_0, angle: theta } );

        drawPath( [ center, point ], group );
    }

};

// FUNCTION TO DRAW THE LABELS OF EACH AXIS IN THE RADAR CHART

const drawText = ( text, point, isAxis, group ) =>
{
    if ( isAxis )
    {
        const xSpacing = text.toString().includes( "." ) ? 30 : 22;
        group.append( "text" )
            .attr( "x", point.x - xSpacing )
            .attr( "y", point.y + 5 )
            .html( text )
            .style( "text-anchor", "middle" )
            .attr( "fill", "darkgrey" )
            .style( "font-size", "12px" )
            .style( "font-family", "sans-serif" );
    }
    else
    {
        group.append( "text" )
            .attr( "x", point.x )
            .attr( "y", point.y )
            .html( text )
            .style( "text-anchor", "middle" )
            .attr( "fill", "darkgrey" )
            .style( "font-size", "18px" )
            .style( "font-family", "sans-serif" );
    }

};

// SINCE POKEMON BASE STATS HAVE A MAX OF 255, I CHOSE TO HAVE 5 LEVELS EVENLY SPACED

const ticks = [0, 51, 102, 153, 204, 255]
const drawAxis = ( ticks, levelsCount ) =>
{
    const groupL = g.append( "g" ).attr( "class", "tick-lines" );
    const point = generatePoint( { length: r_0, angle: 0 } );
    drawPath( [ center, point ], groupL );

    const groupT = g.append( "g" ).attr( "class", "ticks" );

    ticks.forEach( ( d, i ) =>
    {
        const r = ( i / levelsCount ) * r_0;
        const p = generatePoint( { length: r, angle: 0 } );
        const points =
            [
                p,
                {
                    ...p,
                    x: p.x - 10
                }

            ];
        drawPath( points, groupL );
        drawText( d, p, true, groupT );
    } );
};

// HELPER FUNCTION - DRAWS THE VERTEXES REPRESENTING WHERE THE ACTUAL BASE STAT LIES

const drawCircles = points =>
{

    g.append( "g" )
        .attr( "class", "indic" )
        .selectAll( "circle" )
        .data( points )
        .enter()
        .append( "circle" )
        .attr( "cx", d => d.x )
        .attr( "cy", d => d.y )
        .attr( "r", 4 );
};

// THIS IS THE FUNCTION THAT DRAWS THE SHAPES, VERTEXES, AND AREAS FOR THE SELECTED
// AND MATCHED POKEMON IN THE UPDATE FUNCTION

const drawData = ( dataset, n , which_pokemon) =>
{
    const points = [];
    dataset.forEach( ( d, i ) => 
    {
        const len = scale( d.value );
        const theta = i * ( 2 * Math.PI / n );

        points.push(
            {
                ...generatePoint( { length: len, angle: theta } ),
                value: d.value
            } );
    } );
    const group = g.append( "g" ).attr( "class", d => {
    if (which_pokemon === 1) {return "shape_selected"} return "shape_matched";
    });

    drawPath( [ ...points, points[ 0 ] ], group );
    drawCircles( points );
};

  // SAMPLE DATASET SO DRAWLABELS KNOWS HOW TO LABEL EVERYTHING
  // EVEN BEFORE THE FIRST DOT IS CLICKED
  const sample_pokemon = monbyName.get("Mudkip")
  // const matched_pokemon = monbyName.get(target_pokemon.matched_name)
  // https://www.react-graph-gallery.com/2d-density-plot
  const sample_target = [
    { name: "hp", value: sample_pokemon.hp },
    { name: "attack", value: sample_pokemon.attack },
    { name: "sp_attack", value: sample_pokemon.sp_attack },
    { name: "speed", value: sample_pokemon.speed },
    { name: "defense", value: sample_pokemon.defense },
    { name: "sp_defense", value: sample_pokemon.sp_defense }
]

  // LABELS ALL SIX BASE STATS

  const drawLabels = ( dataset, sideCount ) =>
  {
      const groupL = g.append( "g" ).attr( "class", "labels" );
      for ( let vertex = 0; vertex < sideCount; vertex++ ) 
      {

          const angle = vertex * polyangle;
          const label = dataset[ vertex ].name;
          const point = generatePoint( { length: 0.77 * ( width2 / 2 ), angle } );

          drawText( label, point, false, groupL );
      }
  };

  // CALLS THE ABOVE FUNCTIONS TO ACTUALLY CREATE THE BASE OF THE RADAR PLOT

  generateAndDrawLevels( NUM_OF_LEVEL, NUM_OF_SIDES );
  generateAndDrawLines( NUM_OF_SIDES );
  drawAxis( ticks, NUM_OF_LEVEL );
  drawLabels( sample_target, NUM_OF_SIDES );

};

// If anything above throws, show the message on the page instead of leaving a
// blank screen with the real message hidden in the Console.
main().catch(err => {
  console.error(err);
  const box = d3.select("body").insert("div", "#chart").attr("class", "error");
  box.append("b").text("Something went wrong: ");
  box.append("code").text(err.message);
  box.append("p").html("Press F12 and read the red message in the Console: it names the file and the line. " +
      "If it mentions CORS, fetch, or <code>file://</code>, you opened this page by double-clicking it; " +
      "start a local server instead.");
});