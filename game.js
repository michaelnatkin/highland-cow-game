/**
 * Highland Quest: The Legend of Hamish McFluff
 * A Sierra-style adventure game featuring Highland Cows
 */

class SoundManager {
    constructor() {
        this.audioContext = null;
        this.enabled = true;
    }

    init() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.log('Web Audio API not supported');
            this.enabled = false;
        }
    }

    playTone(frequency, duration, type = 'square', volume = 0.3) {
        if (!this.enabled || !this.audioContext) return;
        
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        
        oscillator.frequency.value = frequency;
        oscillator.type = type;
        
        gainNode.gain.setValueAtTime(volume, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);
        
        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + duration);
    }

    playSuccess() {
        this.playTone(523.25, 0.1); // C5
        setTimeout(() => this.playTone(659.25, 0.1), 100); // E5
        setTimeout(() => this.playTone(783.99, 0.2), 200); // G5
    }

    playError() {
        this.playTone(200, 0.2, 'sawtooth', 0.2);
    }

    playPickup() {
        this.playTone(880, 0.1);
        setTimeout(() => this.playTone(1100, 0.15), 80);
    }

    playDialogue() {
        this.playTone(440, 0.05);
    }

    playMove() {
        this.playTone(330, 0.08, 'triangle', 0.2);
    }

    playMagic() {
        for (let i = 0; i < 5; i++) {
            setTimeout(() => this.playTone(400 + i * 100, 0.15, 'sine', 0.2), i * 100);
        }
    }

    playVictory() {
        const notes = [523.25, 659.25, 783.99, 1046.50, 783.99, 1046.50];
        notes.forEach((note, i) => {
            setTimeout(() => this.playTone(note, 0.2), i * 150);
        });
    }

    playMoo() {
        this.playTone(150, 0.3, 'sawtooth', 0.2);
        setTimeout(() => this.playTone(130, 0.4, 'sawtooth', 0.15), 300);
    }
}

class HighlandQuest {
    constructor() {
        this.score = 0;
        this.maxScore = 100;
        this.inventory = [];
        this.currentRoom = 'farm';
        this.gameFlags = {
            talkedToFarmer: false,
            barnOpen: false,
            gotRope: false,
            gotEggs: false,
            tradedEggs: false,
            gotLantern: false,
            boughtWhisky: false,
            talkedToInnkeeper: false,
            learnedSecret: false,
            solvedStones: false,
            gotThistle: false,
            crossedBridge: false,
            forestLit: false,
            guardDistracted: false,
            dungeonOpen: false,
            freedHamish: false,
            coinFound: false,
            metWildCow: false,
            gotHaggis: false
        };
        
        this.textHistory = [];
        this.sound = new SoundManager();
        this.init();
    }

    init() {
        this.setupRooms();
        this.setupEventListeners();
    }

    setupRooms() {
        this.rooms = {
            farm: {
                name: 'MacDuff Farm',
                image: 'images/farm.png',
                description: 'You stand in the yard of MacDuff Farm, your family\'s homestead. The morning mist clings to the rolling hills. Your herd of Highland cows grazes peacefully - all except Hamish, your prize bull, who was stolen in the night! Old Farmer MacDuff stands by the farmhouse, looking worried. A weathered BARN sits to the north. A path leads EAST to the village.',
                exits: { east: 'village', north: 'barn' },
                items: ['rock'],
                look: {
                    rock: 'A large flat rock near the barn. Something glints underneath it.',
                    barn: 'The old wooden barn where you keep your tools. The door is locked with a rusty padlock.',
                    farmer: 'Old Farmer MacDuff wrings his hands nervously. His weathered face shows years of hard work and love for his cows.',
                    cows: 'Beautiful ginger Highland cows with their magnificent shaggy coats and long curved horns. They moo sadly, missing Hamish.',
                    farmhouse: 'Your cozy stone farmhouse with smoke rising from the chimney.',
                    hills: 'The misty Scottish Highlands stretch endlessly, beautiful but hiding danger.'
                }
            },
            barn: {
                name: 'Inside the Barn',
                image: 'images/barn.png',
                description: 'The barn smells of hay and leather. Rusty farming tools hang on the walls. A Highland cow calf watches you with curious eyes from her pen, her fluffy ginger coat catching the light through gaps in the wooden walls. A sturdy ROPE hangs from a hook. Some CHICKENS cluck in the corner.',
                exits: { south: 'farm' },
                items: ['rope', 'eggs'],
                look: {
                    rope: 'A strong hemp rope, well-worn but reliable. Could be useful for climbing or tying things.',
                    calf: 'Little Bonnie, the sweetest calf. She has the same noble brow as her father Hamish.',
                    tools: 'Pitchforks, shovels, and other farming implements. Nothing particularly useful for your quest.',
                    chickens: 'A few hens scratch at the ground. There are some fresh EGGS in their nest.',
                    hay: 'Golden hay stacked in bales. It smells sweet and earthy.',
                    eggs: 'Three large brown eggs, still warm from the hens.'
                }
            },
            village: {
                name: 'Village of Glenmoorie',
                image: 'images/village.png',
                description: 'The quaint village of Glenmoorie bustles with morning activity. Stone cottages with thatched roofs line the cobbled street. A Highland cow pulls a cart laden with vegetables past the village SHOP. The warm glow of THE WEE DRAM INN beckons from the north. The path continues EAST toward the moors, and WEST leads back to your farm.',
                exits: { west: 'farm', north: 'inn', east: 'moor' },
                items: [],
                look: {
                    shop: 'McTavish\'s General Store - "We Buy and Sell Everything!" A lantern hangs in the window.',
                    inn: 'The Wee Dram Inn, the local tavern. Looks cozy and warm inside.',
                    cow: 'A patient Highland cow named Bessie pulls the vegetable cart. She gives you a knowing look.',
                    cottages: 'Charming stone cottages where the villagers live. Smoke rises from their chimneys.',
                    street: 'Worn cobblestones polished by centuries of foot traffic.',
                    cart: 'A wooden cart full of turnips, carrots, and potatoes.'
                }
            },
            inn: {
                name: 'The Wee Dram Inn',
                image: 'images/inn.png',
                description: 'The tavern is warm and cozy, lit by a crackling fire. A stuffed Highland cow head hangs above the bar - a magnificent specimen with enormous horns. The INNKEEPER polishes glasses behind the bar. A few locals nurse their drinks. You notice a COIN glinting under one of the tables. The exit is SOUTH.',
                exits: { south: 'village' },
                items: ['coin'],
                look: {
                    innkeeper: 'Tavish McSporran, a portly man with a magnificent red beard. He knows all the gossip in the Highlands.',
                    fire: 'A warm peat fire crackles merrily, casting dancing shadows.',
                    cowhead: 'The mounted head of "Big Angus," a legendary Highland bull from a century ago. His eyes seem to follow you.',
                    coin: 'A silver coin - must have fallen from someone\'s pocket.',
                    tables: 'Rough wooden tables scarred by years of use.',
                    locals: 'A few farmers drink quietly, muttering about the recent cattle thefts.'
                }
            },
            moor: {
                name: 'The Misty Moor',
                image: 'images/moor.png',
                description: 'You traverse the wild moorland, where heather paints the landscape purple. A wild Highland cow grazes in the distance, her long horns silhouetted against the grey sky. A broken BRIDGE spans a rushing stream to the NORTH - too dangerous to cross without help. To the WEST lies the village, and a mysterious STONE CIRCLE is visible to the EAST.',
                exits: { west: 'village', east: 'stones', north: 'forest' },
                items: [],
                look: {
                    cow: 'A magnificent wild Highland cow, her ginger coat thick and untamed. She seems ancient and wise.',
                    bridge: 'The old stone bridge has partially collapsed. The gap is about ten feet - too far to jump, but you might cross with a rope.',
                    stream: 'A fast-moving Highland stream. The water is icy cold and the current strong.',
                    heather: 'Purple heather blooms across the moorland, beautiful and fragrant.',
                    stones: 'In the distance, ancient standing stones rise from the mist.',
                    mist: 'Ethereal mist swirls around you, carrying the scent of peat and wildflowers.'
                }
            },
            stones: {
                name: 'The Standing Stones',
                image: 'images/stones.png',
                description: 'Ancient standing stones form a circle atop a grassy hill. Carved with mysterious symbols, they hum with old magic. A venerable Highland cow stands in the center - her coat silver with age, her eyes deep with wisdom. She is Morag, the Oracle Cow, guardian of ancient knowledge. The moor lies to the WEST.',
                exits: { west: 'moor' },
                items: [],
                look: {
                    morag: 'Morag the Oracle Cow. Her silver coat shimmers with an otherworldly light. Ancient runes are braided into her fur.',
                    stones: 'Massive standing stones covered in spiral carvings. They seem to pulse with hidden energy.',
                    symbols: 'The symbols depict the sun, moon, and... thistles? They form a pattern.',
                    thistle: 'A magical golden thistle grows at the base of the central stone, protected by an invisible barrier.',
                    hill: 'The hill offers a commanding view of the Highlands. To the north, you can see a dark castle on a distant peak.',
                    runes: 'The runes glow faintly. One seems to form words: "Speak of the flower that crowns the Highlands, sharp yet proud."'
                }
            },
            forest: {
                name: 'The Dark Forest',
                image: 'images/forest.png',
                description: function() {
                    if (this.gameFlags.forestLit) {
                        return 'Your lantern illuminates the forest path. Highland cows graze in a moonlit clearing - these are the Baron\'s stolen herd! They watch you hopefully. The path leads NORTH to the castle gates, and SOUTH back to the moor.';
                    }
                    return 'The forest is pitch black. You can barely see your hand in front of your face. You hear the soft breathing of cattle somewhere nearby - Highland cows! But it\'s too dark to proceed safely. The moor is SOUTH.';
                }.bind(this),
                exits: { south: 'moor', north: 'castle' },
                items: [],
                look: {
                    cows: function() {
                        if (this.gameFlags.forestLit) {
                            return 'A dozen Highland cows huddle together. They\'ve been branded with the Baron\'s mark but still yearn for freedom.';
                        }
                        return 'You can hear them breathing in the darkness, but cannot see them.';
                    }.bind(this),
                    trees: 'Gnarled oaks and twisted pines block out the sky.',
                    path: function() {
                        if (this.gameFlags.forestLit) {
                            return 'A winding path leads north toward the castle.';
                        }
                        return 'You cannot see the path in this darkness.';
                    }.bind(this),
                    lantern: function() {
                        if (this.gameFlags.forestLit) {
                            return 'Your lantern casts a warm, reassuring glow.';
                        }
                        return 'You don\'t have a lit lantern.';
                    }.bind(this)
                }
            },
            castle: {
                name: 'Castle Blackfleece',
                image: 'images/castle.png',
                description: function() {
                    if (this.gameFlags.guardDistracted) {
                        return 'The castle gates stand unguarded. The drunk guard snores loudly nearby, clutching his empty whisky bottle. Highland cows in the courtyard wear jeweled collars - the Baron\'s "collection." The castle DUNGEON entrance is now accessible. The forest is SOUTH.';
                    }
                    return 'Castle Blackfleece looms before you, dark and imposing. A burly GUARD blocks the gate, a cruel whip at his belt. Through the bars, you can see Highland cows in the courtyard, wearing ridiculous jeweled collars. The forest path leads SOUTH.';
                }.bind(this),
                exits: { south: 'forest', north: 'dungeon' },
                items: [],
                look: {
                    guard: function() {
                        if (this.gameFlags.guardDistracted) {
                            return 'The guard is passed out, snoring loudly. He won\'t wake for hours.';
                        }
                        return 'A massive guard with arms like tree trunks. He looks bored but alert. He keeps eyeing something... is he thirsty?';
                    }.bind(this),
                    castle: 'Baron Blackfleece\'s fortress. Built to intimidate, with black stone walls and barbed turrets.',
                    cows: 'The Baron\'s "collection" of prize Highland cows. They look miserable in their gaudy collars.',
                    gate: function() {
                        if (this.gameFlags.guardDistracted) {
                            return 'The iron gate stands open. The path to the dungeon is clear.';
                        }
                        return 'Heavy iron gates. No way through while the guard watches.';
                    }.bind(this),
                    dungeon: 'A dark stairway leads down into the castle dungeon. That must be where Hamish is held!'
                }
            },
            dungeon: {
                name: 'The Castle Dungeon',
                image: 'images/dungeon.png',
                description: function() {
                    if (this.gameFlags.freedHamish) {
                        return 'The dungeon cell stands empty. Hamish is free! The magical chains lie broken on the ground. Time to escape! The exit is SOUTH.';
                    }
                    return 'The dungeon is cold and damp. And there, in a cell bound by glowing magical chains, is HAMISH! Your beloved Highland cow looks at you with hope in his big brown eyes. His magnificent ginger coat is matted but his spirit is unbroken. The chains pulse with dark magic - ordinary tools won\'t break them. The stairs lead SOUTH to the courtyard.';
                }.bind(this),
                exits: { south: 'castle' },
                items: [],
                look: {
                    hamish: function() {
                        if (this.gameFlags.freedHamish) {
                            return 'Hamish stands proud and free, ready to go home!';
                        }
                        return 'Your beloved Hamish McFluff! His long ginger fur is tangled, but his noble bearing remains. He moos softly, recognizing you. The magical chains bind him tight.';
                    }.bind(this),
                    chains: function() {
                        if (this.gameFlags.freedHamish) {
                            return 'Broken chain links, their dark magic dispelled by the power of the golden thistle.';
                        }
                        return 'Glowing purple chains made of dark magic. They pulse with an evil energy. Only something of pure Highland magic could break them.';
                    }.bind(this),
                    cell: 'A grim stone cell. Hamish barely fits inside.',
                    walls: 'Cold stone walls drip with moisture. Scratched into the rock are the marks of previous prisoners.'
                }
            }
        };
    }

    setupEventListeners() {
        // Title screen
        document.getElementById('title-screen').addEventListener('click', () => this.startGame());
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space' && !document.getElementById('title-screen').classList.contains('hidden')) {
                this.startGame();
            }
        });

        // Parser input
        const input = document.getElementById('parser-input');
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                const command = input.value.trim();
                if (command) {
                    this.parseCommand(command);
                    input.value = '';
                }
            }
        });

        // Play again button
        document.getElementById('play-again').addEventListener('click', () => location.reload());
    }

    startGame() {
        document.getElementById('title-screen').classList.add('hidden');
        document.getElementById('game-screen').classList.remove('hidden');
        
        // Initialize audio on user interaction
        this.sound.init();
        this.sound.playSuccess();
        
        this.displayText('═══════════════════════════════════════════', 'info');
        this.displayText('HIGHLAND QUEST: The Legend of Hamish McFluff', 'highlight');
        this.displayText('═══════════════════════════════════════════', 'info');
        this.displayText('');
        this.displayText('You are Angus MacDuff, a young Highland farmer. Last night, the villainous Baron Blackfleece stole your prize Highland cow, the magnificent Hamish McFluff, to add to his wicked collection.', 'info');
        this.displayText('');
        this.displayText('You must journey through the Scottish Highlands, solve ancient mysteries, and rescue Hamish before it\'s too late!', 'info');
        this.displayText('');
        this.displayText('Type commands like: LOOK, GO NORTH, TAKE ROPE, TALK TO FARMER, USE ROPE, INVENTORY', 'success');
        this.displayText('═══════════════════════════════════════════', 'info');
        
        this.enterRoom('farm');
    }

    enterRoom(roomId) {
        const room = this.rooms[roomId];
        if (!room) return;

        // Check if can enter forest going north from moor
        if (roomId === 'forest' && !this.gameFlags.crossedBridge) {
            this.displayText('The bridge is broken! You need a way to cross the gap.', 'error');
            return;
        }

        // Check if can enter dungeon
        if (roomId === 'dungeon' && !this.gameFlags.guardDistracted) {
            this.displayText('The guard blocks your way! You cannot enter the dungeon.', 'error');
            return;
        }

        this.currentRoom = roomId;
        this.updateScene();
        this.sound.playMove();
        
        const desc = typeof room.description === 'function' ? room.description() : room.description;
        this.displayText('');
        this.displayText(`━━━ ${room.name} ━━━`, 'highlight');
        this.displayText(desc);
    }

    updateScene() {
        const room = this.rooms[this.currentRoom];
        document.getElementById('scene-image').src = room.image;
        document.getElementById('location-name').textContent = room.name;
        document.getElementById('score').textContent = `Score: ${this.score} of ${this.maxScore}`;
        this.updateInventory();
    }

    updateInventory() {
        const container = document.getElementById('inventory-items');
        container.innerHTML = '';
        
        this.inventory.forEach(item => {
            const div = document.createElement('div');
            div.className = 'inventory-item';
            div.textContent = item.toUpperCase();
            container.appendChild(div);
        });
    }

    displayText(text, className = '') {
        const gameText = document.getElementById('game-text');
        const p = document.createElement('p');
        p.textContent = text;
        if (className) p.className = className;
        gameText.appendChild(p);
        gameText.scrollTop = gameText.scrollHeight;
        
        // Play appropriate sound
        if (className === 'error') {
            this.sound.playError();
        } else if (className === 'dialogue') {
            this.sound.playDialogue();
        }
    }

    parseCommand(input) {
        const cmd = input.toLowerCase().trim();
        this.displayText(`> ${input}`, 'info');

        // Parse the command
        const words = cmd.split(/\s+/);
        const verb = words[0];
        const rest = words.slice(1).join(' ');

        // Movement commands
        if (['go', 'walk', 'move', 'travel'].includes(verb)) {
            this.handleMovement(rest);
        } else if (['north', 'south', 'east', 'west', 'n', 's', 'e', 'w', 'up', 'down'].includes(verb)) {
            this.handleMovement(verb);
        }
        // Look commands
        else if (['look', 'examine', 'inspect', 'l', 'x'].includes(verb)) {
            if (!rest || rest === 'around' || rest === 'room') {
                this.lookAround();
            } else {
                this.lookAt(rest.replace(/^(at |the )/i, ''));
            }
        }
        // Take/Get commands
        else if (['take', 'get', 'grab', 'pick', 'pickup'].includes(verb)) {
            this.takeItem(rest.replace(/^(up |the )/i, ''));
        }
        // Talk commands
        else if (['talk', 'speak', 'ask', 'chat'].includes(verb)) {
            this.talkTo(rest.replace(/^(to |with |the )/i, ''));
        }
        // Use commands
        else if (['use', 'apply'].includes(verb)) {
            this.useItem(rest.replace(/^the /i, ''));
        }
        // Give commands
        else if (['give', 'offer', 'trade', 'show'].includes(verb)) {
            this.giveItem(rest);
        }
        // Buy commands
        else if (['buy', 'purchase'].includes(verb)) {
            this.buyItem(rest.replace(/^(a |the )/i, ''));
        }
        // Inventory
        else if (['inventory', 'inv', 'i', 'items'].includes(verb)) {
            this.showInventory();
        }
        // Help
        else if (['help', 'commands', '?', 'hint'].includes(verb)) {
            this.showHelp();
        }
        // Open
        else if (['open', 'unlock'].includes(verb)) {
            this.openThing(rest.replace(/^the /i, ''));
        }
        // Light
        else if (['light', 'ignite'].includes(verb)) {
            this.lightItem(rest.replace(/^the /i, ''));
        }
        // Read
        else if (['read'].includes(verb)) {
            this.readThing(rest.replace(/^the /i, ''));
        }
        // Pet/Touch
        else if (['pet', 'touch', 'pat'].includes(verb)) {
            this.petThing(rest.replace(/^the /i, ''));
        }
        // Say/Speak answer
        else if (['say', 'answer', 'speak'].includes(verb)) {
            this.sayWord(rest.replace(/^"/g, '').replace(/"$/g, ''));
        }
        // Free/Release
        else if (['free', 'release', 'save', 'rescue'].includes(verb)) {
            this.freeThing(rest.replace(/^the /i, ''));
        }
        // Break
        else if (['break', 'destroy', 'smash'].includes(verb)) {
            this.breakThing(rest.replace(/^the /i, ''));
        }
        // Cross bridge
        else if (['cross'].includes(verb)) {
            if (rest.includes('bridge') || rest.includes('gap') || rest.includes('stream')) {
                this.crossBridge();
            } else {
                this.displayText('Cross what?', 'error');
            }
        }
        // Moo command (easter egg!)
        else if (['moo', 'mooo', 'moooo'].includes(verb)) {
            this.sound.playMoo();
            this.displayText('MOO! The Highland cows in the area moo back appreciatively!', 'success');
        }
        // Unknown command
        else {
            this.displayText('I don\'t understand that command. Type HELP for a list of commands.', 'error');
        }
    }

    handleMovement(direction) {
        const dir = direction.charAt(0).toLowerCase();
        const fullDir = { n: 'north', s: 'south', e: 'east', w: 'west', u: 'up', d: 'down' }[dir] || direction;
        
        const room = this.rooms[this.currentRoom];
        const exit = room.exits[fullDir];
        
        if (exit) {
            this.enterRoom(exit);
        } else {
            this.displayText('You cannot go that way.', 'error');
        }
    }

    lookAround() {
        const room = this.rooms[this.currentRoom];
        const desc = typeof room.description === 'function' ? room.description() : room.description;
        this.displayText(desc);
    }

    lookAt(thing) {
        const room = this.rooms[this.currentRoom];
        const lookItem = room.look[thing];
        
        if (lookItem) {
            const desc = typeof lookItem === 'function' ? lookItem() : lookItem;
            this.displayText(desc);
        } else if (this.inventory.includes(thing)) {
            this.describeInventoryItem(thing);
        } else {
            this.displayText(`You don't see any ${thing} here.`, 'error');
        }
    }

    describeInventoryItem(thing) {
        const descriptions = {
            key: 'A rusty iron key. It looks like it fits an old padlock.',
            rope: 'A strong hemp rope, about 20 feet long. Perfect for crossing gaps.',
            eggs: 'Three fresh brown eggs. Someone might want to trade for these.',
            lantern: 'A brass lantern filled with oil. It\'s not lit yet.',
            coin: 'A silver coin with the old king\'s face. Worth a dram of whisky.',
            whisky: 'A bottle of fine Highland whisky. The amber liquid glows warmly.',
            thistle: 'A magical golden thistle! It radiates pure Highland magic.'
        };
        this.displayText(descriptions[thing] || 'A useful item.');
    }

    takeItem(item) {
        const room = this.rooms[this.currentRoom];
        
        // Special cases
        if (this.currentRoom === 'farm' && item === 'key') {
            if (!this.inventory.includes('key')) {
                this.inventory.push('key');
                this.displayText('You lift the rock and find a rusty key underneath. Taken!', 'success');
                this.addScore(5);
            } else {
                this.displayText('You already have the key.', 'error');
            }
            return;
        }
        
        if (this.currentRoom === 'barn') {
            if (!this.gameFlags.barnOpen) {
                this.displayText('You need to get into the barn first!', 'error');
                return;
            }
            if (item === 'rope') {
                if (!this.inventory.includes('rope')) {
                    this.inventory.push('rope');
                    this.gameFlags.gotRope = true;
                    this.displayText('You take the sturdy rope from the hook. This could be useful!', 'success');
                    this.addScore(5);
                } else {
                    this.displayText('You already have the rope.', 'error');
                }
                return;
            }
            if (item === 'eggs' || item === 'egg') {
                if (!this.inventory.includes('eggs')) {
                    this.inventory.push('eggs');
                    this.gameFlags.gotEggs = true;
                    this.displayText('You carefully gather the warm eggs. The hens cluck in approval.', 'success');
                    this.addScore(5);
                } else {
                    this.displayText('You already have the eggs.', 'error');
                }
                return;
            }
        }

        if (this.currentRoom === 'inn' && item === 'coin') {
            if (!this.gameFlags.coinFound) {
                this.inventory.push('coin');
                this.gameFlags.coinFound = true;
                this.displayText('You discreetly pocket the silver coin. Finders keepers!', 'success');
                this.addScore(5);
            } else {
                this.displayText('You already found the coin.', 'error');
            }
            return;
        }

        if (this.currentRoom === 'stones' && (item === 'thistle' || item === 'golden thistle')) {
            if (!this.gameFlags.solvedStones) {
                this.displayText('An invisible barrier prevents you from touching the thistle. Perhaps there\'s a riddle to solve...', 'error');
            } else if (!this.inventory.includes('thistle')) {
                this.inventory.push('thistle');
                this.gameFlags.gotThistle = true;
                this.displayText('The golden thistle comes free! It pulses with warm, ancient magic. Morag moos approvingly.', 'success');
                this.addScore(15);
            } else {
                this.displayText('You already have the thistle.', 'error');
            }
            return;
        }

        this.displayText(`You can't take the ${item}.`, 'error');
    }

    talkTo(person) {
        if (this.currentRoom === 'farm' && (person === 'farmer' || person === 'macduff' || person === 'old farmer macduff')) {
            if (!this.gameFlags.talkedToFarmer) {
                this.displayText('"Och, laddie! Baron Blackfleece\'s men took Hamish in the dead of night! Ye must rescue him!"', 'dialogue');
                this.displayText('"Check under yon big rock - I hid a spare barn key there. Ye\'ll need the rope from the barn."', 'dialogue');
                this.displayText('"Head to the village - the innkeeper Tavish knows the secret path to the castle!"', 'dialogue');
                this.gameFlags.talkedToFarmer = true;
                this.addScore(5);
            } else {
                this.displayText('"Hurry, laddie! Hamish needs ye! Talk to Tavish at the inn - he knows the way!"', 'dialogue');
            }
            return;
        }

        if (this.currentRoom === 'village' && person === 'shopkeeper') {
            this.displayText('"Welcome to McTavish\'s! I\'ve a fine lantern here - perfect for dark places. I\'d trade it for some fresh eggs!"', 'dialogue');
            return;
        }

        if (this.currentRoom === 'inn' && (person === 'innkeeper' || person === 'tavish' || person === 'bartender' || person === 'barkeeper')) {
            if (this.gameFlags.learnedSecret) {
                this.displayText('"Remember, laddie - the bridge is broken, ye\'ll need rope! And the castle guard loves his whisky..."', 'dialogue');
            } else if (this.gameFlags.boughtWhisky && !this.gameFlags.learnedSecret) {
                this.displayText('"Ah, that whisky hit the spot! Alright, I\'ll tell ye the secret..."', 'dialogue');
                this.displayText('"The path to Castle Blackfleece goes through the moor, past the stone circle, and through the dark forest."', 'dialogue');
                this.displayText('"But beware - the forest is pitch black! Ye\'ll need a lantern. And that guard... he has a weakness for whisky!"', 'dialogue');
                this.displayText('"The Baron bound Hamish with magic chains. Only the power of the Golden Thistle from the standing stones can break them!"', 'dialogue');
                this.gameFlags.learnedSecret = true;
                this.addScore(10);
            } else {
                this.displayText('"Aye, I know secrets about the Baron\'s castle... but I\'m mighty thirsty. BUY me a WHISKY and we\'ll talk!"', 'dialogue');
                this.gameFlags.talkedToInnkeeper = true;
            }
            return;
        }

        if (this.currentRoom === 'moor' && (person === 'cow' || person === 'wild cow' || person === 'highland cow')) {
            if (!this.gameFlags.metWildCow) {
                this.displayText('The wild Highland cow eyes you with ancient wisdom.', 'dialogue');
                this.displayText('"Moo... I am Heather, daughter of these wild moors. Seek Morag at the stones - she guards the Golden Thistle."', 'dialogue');
                this.displayText('"Only the pure of heart may take it. And you, young farmer, your love for Hamish shines true."', 'dialogue');
                this.gameFlags.metWildCow = true;
                this.addScore(5);
            } else {
                this.displayText('"Seek the stones to the east, young one. Morag awaits."', 'dialogue');
            }
            return;
        }

        if (this.currentRoom === 'stones' && (person === 'morag' || person === 'cow' || person === 'oracle' || person === 'oracle cow')) {
            if (this.gameFlags.solvedStones) {
                this.displayText('"You have proven yourself worthy. Take the Golden Thistle and save Hamish! The Highlands are counting on you."', 'dialogue');
            } else {
                this.displayText('Morag\'s ancient voice echoes in your mind:', 'dialogue');
                this.displayText('"To claim the thistle, you must answer my riddle..."', 'dialogue');
                this.displayText('"I am the flower that crowns the Highlands, sharp yet proud. What am I?"', 'dialogue');
                this.displayText('(Type SAY followed by your answer)', 'info');
            }
            return;
        }

        if (this.currentRoom === 'castle' && person === 'guard') {
            if (this.gameFlags.guardDistracted) {
                this.displayText('The guard is unconscious and snoring loudly. No point talking to him now.', 'error');
            } else {
                this.displayText('"Halt! No one enters Castle Blackfleece! Now leave before I... *yawn*... wait, is that whisky I smell?"', 'dialogue');
            }
            return;
        }

        if (this.currentRoom === 'dungeon' && (person === 'hamish' || person === 'cow')) {
            if (this.gameFlags.freedHamish) {
                this.displayText('Hamish moos joyfully, nuzzling you with his big fluffy head. He\'s ready to go home!', 'dialogue');
            } else {
                this.displayText('Hamish looks at you with big, hopeful eyes and lets out a plaintive moo.', 'dialogue');
                this.displayText('"Moooo... (Please save me! These chains burn with dark magic!)"', 'dialogue');
            }
            return;
        }

        this.displayText(`You can't talk to ${person}.`, 'error');
    }

    useItem(item) {
        if (this.currentRoom === 'farm' && (item === 'key' || item === 'key on barn' || item === 'key on lock' || item === 'key on door')) {
            if (this.inventory.includes('key')) {
                this.gameFlags.barnOpen = true;
                this.displayText('You unlock the rusty padlock with a satisfying click. The barn door swings open!', 'success');
                this.addScore(5);
            } else {
                this.displayText('You don\'t have a key.', 'error');
            }
            return;
        }

        if (item === 'rope' || item === 'rope on bridge') {
            if (this.currentRoom === 'moor' && this.inventory.includes('rope')) {
                this.crossBridge();
            } else if (!this.inventory.includes('rope')) {
                this.displayText('You don\'t have a rope.', 'error');
            } else {
                this.displayText('You can\'t use the rope here.', 'error');
            }
            return;
        }

        if ((item === 'lantern' || item === 'light lantern') && this.inventory.includes('lantern')) {
            if (this.currentRoom === 'forest' || this.currentRoom === 'moor') {
                this.lightItem('lantern');
            } else {
                this.displayText('You don\'t need to light the lantern here.', 'error');
            }
            return;
        }

        if ((item === 'thistle' || item === 'golden thistle' || item === 'thistle on chains' || item === 'thistle on hamish')) {
            if (this.currentRoom === 'dungeon' && this.inventory.includes('thistle') && !this.gameFlags.freedHamish) {
                this.freeThing('hamish');
            } else if (!this.inventory.includes('thistle')) {
                this.displayText('You don\'t have a thistle.', 'error');
            } else {
                this.displayText('You can\'t use the thistle here.', 'error');
            }
            return;
        }

        if ((item === 'whisky' || item === 'whisky on guard' || item === 'whisky to guard')) {
            if (this.currentRoom === 'castle' && this.inventory.includes('whisky') && !this.gameFlags.guardDistracted) {
                this.giveItem('whisky to guard');
            } else {
                this.displayText('You can\'t use the whisky here.', 'error');
            }
            return;
        }

        this.displayText(`You can't use ${item} here.`, 'error');
    }

    giveItem(command) {
        // Parse "give X to Y" or "trade X for Y"
        const match = command.match(/(\w+)\s+(?:to|for)\s+(\w+)/i);
        
        if (this.currentRoom === 'village' && (command.includes('eggs') || command.includes('egg'))) {
            if (this.inventory.includes('eggs')) {
                this.inventory = this.inventory.filter(i => i !== 'eggs');
                this.inventory.push('lantern');
                this.gameFlags.tradedEggs = true;
                this.gameFlags.gotLantern = true;
                this.displayText('The shopkeeper\'s eyes light up!', 'success');
                this.displayText('"Fresh eggs! Here, take this fine lantern. Ye\'ll need it where yer goin\'!"', 'dialogue');
                this.addScore(10);
            } else {
                this.displayText('You don\'t have any eggs to trade.', 'error');
            }
            return;
        }

        if (this.currentRoom === 'inn' && command.includes('whisky') && command.includes('innkeeper')) {
            if (this.gameFlags.boughtWhisky) {
                this.displayText('You already shared a drink with Tavish. Just TALK TO him!', 'info');
            } else {
                this.displayText('You should BUY a WHISKY first - that\'ll get you both a drink!', 'info');
            }
            return;
        }

        if (this.currentRoom === 'castle' && command.includes('whisky') && (command.includes('guard') || !match)) {
            if (this.inventory.includes('whisky') && !this.gameFlags.guardDistracted) {
                this.inventory = this.inventory.filter(i => i !== 'whisky');
                this.gameFlags.guardDistracted = true;
                this.displayText('You offer the whisky to the guard. His eyes go wide with desire.', 'success');
                this.displayText('"Oh! Fine Highland whisky! Don\'t mind if I do..."', 'dialogue');
                this.displayText('The guard grabs the bottle and drinks deeply. Within moments, he slumps against the wall, snoring.', 'success');
                this.displayText('The path to the dungeon is now clear!', 'success');
                this.addScore(10);
            } else if (this.gameFlags.guardDistracted) {
                this.displayText('The guard is already passed out.', 'error');
            } else {
                this.displayText('You don\'t have any whisky.', 'error');
            }
            return;
        }

        this.displayText('Give what to whom?', 'error');
    }

    buyItem(item) {
        if (this.currentRoom === 'inn' && (item === 'whisky' || item === 'drink' || item === 'dram')) {
            if (this.inventory.includes('coin')) {
                this.inventory = this.inventory.filter(i => i !== 'coin');
                this.inventory.push('whisky');
                this.gameFlags.boughtWhisky = true;
                this.displayText('You slide the coin across the bar.', 'success');
                this.displayText('"Ah, a fine choice! A round for us both, laddie!"', 'dialogue');
                this.displayText('Tavish pours two drams - one for you, one for him. He warms up immediately.', 'success');
                this.displayText('You also receive a full bottle of fine Highland whisky to take with you.', 'success');
                this.addScore(5);
            } else {
                this.displayText('You don\'t have any money!', 'error');
            }
            return;
        }

        if (this.currentRoom === 'village' && item === 'lantern') {
            this.displayText('"Sorry, I don\'t take coin for this lantern. But I\'d trade it for some fresh eggs!"', 'dialogue');
            return;
        }

        this.displayText('You can\'t buy that here.', 'error');
    }

    openThing(thing) {
        if (this.currentRoom === 'farm' && (thing === 'barn' || thing === 'door' || thing === 'padlock' || thing === 'lock')) {
            if (this.gameFlags.barnOpen) {
                this.displayText('The barn is already open.', 'error');
            } else if (this.inventory.includes('key')) {
                this.useItem('key');
            } else {
                this.displayText('The barn door is locked with a rusty padlock. You need a key.', 'error');
            }
            return;
        }

        this.displayText(`You can't open the ${thing}.`, 'error');
    }

    lightItem(item) {
        if ((item === 'lantern' || item === 'lamp') && this.inventory.includes('lantern')) {
            if (!this.gameFlags.forestLit) {
                this.gameFlags.forestLit = true;
                this.displayText('You strike a match and light the lantern. A warm glow pushes back the darkness!', 'success');
                this.addScore(5);
                if (this.currentRoom === 'forest') {
                    this.lookAround();
                }
            } else {
                this.displayText('The lantern is already lit.', 'error');
            }
            return;
        }

        this.displayText(`You can't light that.`, 'error');
    }

    readThing(thing) {
        if (this.currentRoom === 'stones' && (thing === 'runes' || thing === 'symbols' || thing === 'stones' || thing === 'carving' || thing === 'carvings')) {
            this.displayText('The ancient runes glow as you study them:', 'info');
            this.displayText('"Speak of the flower that crowns the Highlands, sharp yet proud."', 'dialogue');
            return;
        }

        this.displayText(`You can't read that.`, 'error');
    }

    petThing(thing) {
        if (thing.includes('cow') || thing.includes('calf') || thing === 'hamish' || thing === 'bonnie' || thing === 'morag') {
            this.sound.playMoo();
            if (this.currentRoom === 'barn') {
                this.displayText('You pet little Bonnie. She nuzzles your hand with her soft, fluffy head. Adorable!', 'success');
            } else if (this.currentRoom === 'farm') {
                this.displayText('You pet one of the Highland cows. Her ginger fur is incredibly soft and warm!', 'success');
            } else if (this.currentRoom === 'stones') {
                this.displayText('You gently pet Morag. Her ancient eyes twinkle with approval.', 'success');
            } else if (this.currentRoom === 'dungeon' && !this.gameFlags.freedHamish) {
                this.displayText('You reach through the bars to pet Hamish. He moos softly, grateful for the comfort.', 'success');
            } else if (this.currentRoom === 'dungeon' && this.gameFlags.freedHamish) {
                this.displayText('Hamish presses his big fluffy head against you happily. You did it!', 'success');
            } else {
                this.displayText('You can\'t pet that here.', 'error');
            }
            return;
        }

        this.displayText('You can\'t pet that.', 'error');
    }

    sayWord(word) {
        if (this.currentRoom === 'stones') {
            if (word.toLowerCase() === 'thistle' || word.toLowerCase() === 'the thistle') {
                if (!this.gameFlags.solvedStones) {
                    this.gameFlags.solvedStones = true;
                    this.sound.playMagic();
                    this.displayText('Morag\'s eyes glow with ancient power!', 'success');
                    this.displayText('"CORRECT! The thistle is the crown of Scotland, prickly yet proud!"', 'dialogue');
                    this.displayText('The barrier around the Golden Thistle shimmers and fades!', 'success');
                    this.displayText('You may now TAKE the THISTLE.', 'info');
                    this.addScore(10);
                } else {
                    this.displayText('You have already solved the riddle.', 'error');
                }
            } else {
                this.displayText('Morag shakes her great head slowly.', 'dialogue');
                this.displayText('"That is not the answer. Think carefully about Scotland\'s symbol..."', 'dialogue');
            }
            return;
        }

        this.displayText('There\'s no one here to answer.', 'error');
    }

    freeThing(thing) {
        if (this.currentRoom === 'dungeon' && (thing === 'hamish' || thing === 'cow')) {
            if (this.gameFlags.freedHamish) {
                this.displayText('Hamish is already free!', 'error');
                return;
            }

            if (this.inventory.includes('thistle')) {
                this.sound.playMagic();
                this.displayText('You hold the Golden Thistle against the magical chains!', 'success');
                this.displayText('The thistle blazes with pure Highland light! The dark magic recoils and the chains shatter!', 'success');
                this.displayText('HAMISH IS FREE!', 'highlight');
                this.displayText('');
                this.displayText('Hamish leaps up, his magnificent ginger coat flowing! He moos with joy and nuzzles you gratefully!', 'success');
                setTimeout(() => this.sound.playMoo(), 500);
                this.gameFlags.freedHamish = true;
                this.inventory = this.inventory.filter(i => i !== 'thistle');
                this.addScore(20);
                
                // Trigger ending after a brief pause
                setTimeout(() => this.winGame(), 2000);
            } else {
                this.displayText('The chains are bound by dark magic. You need something with pure Highland power to break them!', 'error');
            }
            return;
        }

        this.displayText(`You can't free that.`, 'error');
    }

    breakThing(thing) {
        if (this.currentRoom === 'dungeon' && thing === 'chains') {
            if (this.inventory.includes('thistle')) {
                this.freeThing('hamish');
            } else {
                this.displayText('The magical chains resist all physical force. You need something magical!', 'error');
            }
            return;
        }

        this.displayText(`You can't break that.`, 'error');
    }

    crossBridge() {
        if (this.currentRoom !== 'moor') {
            this.displayText('There\'s no bridge here.', 'error');
            return;
        }

        if (this.gameFlags.crossedBridge) {
            this.displayText('You\'ve already secured the rope. The bridge is crossable now.', 'info');
            return;
        }

        if (!this.inventory.includes('rope')) {
            this.displayText('The gap is too wide to jump! You need something to cross with.', 'error');
            return;
        }

        this.gameFlags.crossedBridge = true;
        this.displayText('You tie one end of the rope to a sturdy rock and swing the other end across!', 'success');
        this.displayText('It catches on a broken pillar. You carefully shimmy across the gap.', 'success');
        this.displayText('The path north to the forest is now accessible!', 'success');
        this.addScore(10);
    }

    showInventory() {
        if (this.inventory.length === 0) {
            this.displayText('You are carrying nothing.', 'info');
        } else {
            this.displayText('You are carrying:', 'info');
            this.inventory.forEach(item => {
                this.displayText(`  - ${item.charAt(0).toUpperCase() + item.slice(1)}`);
            });
        }
    }

    showHelp() {
        this.displayText('═══════════════════════════════════════════', 'info');
        this.displayText('COMMANDS:', 'highlight');
        this.displayText('  LOOK / L - Examine the room', 'info');
        this.displayText('  LOOK AT [thing] - Examine something', 'info');
        this.displayText('  GO [direction] - Move (NORTH, SOUTH, EAST, WEST)', 'info');
        this.displayText('  TAKE [item] - Pick up an item', 'info');
        this.displayText('  USE [item] - Use an item', 'info');
        this.displayText('  GIVE [item] TO [person] - Give item to someone', 'info');
        this.displayText('  TALK TO [person] - Speak with someone', 'info');
        this.displayText('  OPEN [thing] - Open something', 'info');
        this.displayText('  BUY [item] - Purchase something', 'info');
        this.displayText('  INVENTORY / I - See what you\'re carrying', 'info');
        this.displayText('  SAY [word] - Speak an answer', 'info');
        this.displayText('  PET [cow] - Pet a Highland cow!', 'info');
        this.displayText('═══════════════════════════════════════════', 'info');
    }

    addScore(points) {
        this.score += points;
        document.getElementById('score').textContent = `Score: ${this.score} of ${this.maxScore}`;
        this.sound.playPickup();
    }

    winGame() {
        this.sound.playVictory();
        this.sound.playMoo();
        document.getElementById('game-screen').classList.add('hidden');
        document.getElementById('win-screen').classList.remove('hidden');
        document.getElementById('final-score').textContent = `Final Score: ${this.score} of ${this.maxScore}`;
    }
}

// Initialize game when page loads
window.addEventListener('load', () => {
    window.game = new HighlandQuest();
});
