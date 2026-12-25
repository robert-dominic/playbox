const words = (text: string) => text.trim().split(/\s+/)

export interface WordCategory {
  value: string
  label: string
  words: readonly string[]
}

export const WORD_CATEGORIES: readonly WordCategory[] = [
  {
    value: 'everyday',
    label: 'Everyday',
    words: words(`
    about account across addition after again against agreement almost among amount amusement angle angry animal
    answer apparatus apple approval argument attack attempt attention authority automatic awake balance basin
    basket beautiful because before behaviour belief berry between birth bitter black blade blood board boiling
    bottle brain brake branch brass bread breath brick bridge bright broken brother brown brush bucket building
    burst business butter button camera canvas carriage cause certain chain chalk chance change cheap cheese
    chemical chest chief church circle clean clear clock cloth cloud collar colour comfort committee common
    company complete complex condition conscious control copper cotton cough country cover crack credit crime
    cruel crush current curtain curve cushion damage danger daughter death decision degree delicate dependent
    design desire detail different digestion direction dirty discovery disease disgust distance division doubt
    drain drawer dress drink driving early earth education effect elastic electric engine enough equal error
    event every example exchange existence expansion expert false family father feather feeble feeling female
    fertile fiction field fight finger first fixed flame flight floor flower foolish force forward frame
    frequent friend front fruit future garden general glass glove grain grass great green group growth guide
    hammer hanging happy harbour harmony healthy hearing heart history hollow horse hospital house humour
    important impulse increase industry insect insurance interest invention island jelly jewel journey judge
    kettle knife knowledge language laugh learning leather letter level library light limit linen liquid little
    living loose machine manager market married match material measure medical meeting memory metal middle
    military minute mixed money monkey month morning mother motion mountain mouth muscle music narrow nation
    natural necessary needle nerve night noise normal north number offer office operation opinion opposite
    orange order ornament other owner paint paper parallel parcel paste payment peace pencil person physical
    picture place plane plant plate please pleasure plough pocket point poison polish political porter position
    possible potato powder power present price print prison private probable process produce profit property
    prose protest public purpose quality question quick quiet quite range reaction reading ready reason receipt
    record regret regular relation religion request respect reward rhythm right river rough round scale school
    science scissors screw second secret secretary selection sense separate serious servant shade shake shame
    sharp sheep shelf shirt shock short silver simple sister skirt sleep slope small smash smell smile smoke
    smooth snake sneeze society solid sound south space spade special sponge spoon spring square stage stamp
    start statement station steam steel stick sticky stiff still stitch stocking stomach stone store story
    straight strange street stretch strong structure substance sudden sugar summer support surprise sweet system
    table taste teaching tendency theory there thick thing thought thread throat through thumb thunder ticket
    tight tired together tomorrow tongue tooth touch trade train transport trick trouble trousers twist umbrella
    under value verse vessel violent voice waiting waste watch water weather weight wheel where while whistle
    white window winter woman wound writing wrong yellow yesterday young`),
  },
  {
    value: 'animals',
    label: 'Animals',
    words: words(`
    alligator antelope armadillo badger beaver buffalo butterfly camel caterpillar cheetah chicken chimpanzee
    cobra crocodile dolphin donkey dragonfly eagle elephant falcon ferret flamingo giraffe goldfish gorilla
    grasshopper hamster hedgehog heron hyena iguana jaguar jellyfish kangaroo koala leopard lizard lobster
    meerkat mongoose octopus ostrich otter panda panther parrot peacock pelican penguin platypus porcupine
    rabbit raccoon rhinoceros salmon scorpion seahorse squirrel starfish tiger tortoise turtle vulture walrus
    weasel whale wolverine woodpecker zebra`),
  },
  {
    value: 'food',
    label: 'Food and drink',
    words: words(`
    almond apricot artichoke asparagus avocado bagel banana biscuit blueberry broccoli burrito carrot cashew
    cauliflower chocolate cinnamon coconut coffee cranberry croissant cucumber dumpling espresso falafel garlic
    ginger grapefruit hazelnut honey hummus lasagne lemonade lentil lettuce macaroni mango marmalade meringue
    muffin mushroom mustard noodle nutmeg oatmeal omelette oregano pancake papaya parsley peanut pepper
    pineapple pistachio popcorn pretzel pudding pumpkin radish raspberry risotto saffron sandwich spaghetti
    spinach strawberry sushi turmeric vanilla waffle walnut yogurt`),
  },
  {
    value: 'places',
    label: 'Countries',
    words: words(`
    albania argentina armenia australia austria bangladesh barbados belgium bolivia botswana brazil bulgaria
    cambodia cameroon canada chile colombia croatia denmark ecuador egypt estonia ethiopia finland france
    germany ghana greece guatemala honduras hungary iceland india indonesia ireland italy jamaica japan jordan
    kenya latvia lebanon lithuania madagascar malaysia mexico mongolia morocco mozambique namibia nepal
    netherlands nicaragua nigeria norway pakistan panama paraguay peru philippines poland portugal romania
    rwanda senegal singapore slovakia slovenia somalia spain sweden switzerland tanzania thailand tunisia turkey
    uganda ukraine uruguay venezuela vietnam zambia zimbabwe`),
  },
  {
    value: 'tech',
    label: 'Technology',
    words: words(`
    algorithm android antenna array backend backup bandwidth battery binary bitmap boolean browser buffer cache
    calculator callback circuit compiler component computer container cookie cursor database debugger desktop
    developer directory download emulator encryption endpoint ethernet firewall firmware framework frontend
    function gateway hardware interface internet iterator javascript kernel keyboard laptop library metadata
    microchip middleware modem monitor network operator packet parameter password pipeline pixel processor
    protocol python recursion refactor repository robot router satellite scheduler script sensor server silicon
    software spreadsheet syntax terminal thread transistor typescript variable virtual website wireless`),
  },
  {
    value: 'space',
    label: 'Space',
    words: words(`
    andromeda antimatter apollo asteroid astronaut astronomy atmosphere aurora comet constellation corona cosmic
    cosmonaut crater eclipse equinox exoplanet galaxy gravity horizon hubble jupiter launchpad lunar magnetar
    mercury meteor meteorite milky moonlight nebula neptune neutron observatory orbit parallax planet pluto
    pulsar quasar radiation rocket satellite saturn shuttle singularity solstice spacecraft spacesuit starlight
    stellar sunspot supernova telescope thruster titan universe uranus vacuum venus voyager wormhole zenith`),
  },
]

export const findCategory = (value: string) => WORD_CATEGORIES.find((c) => c.value === value) ?? WORD_CATEGORIES[0]
