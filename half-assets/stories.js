// Each account includes the line it contributes to the final poem.
const stories = {
  "piano": {
    "mother": {
      "lines": [
        "I do not feel sentimental about it.",
        "It was my old piano,",
        "which I only played in fourth or fifth grade.",
        "It’s not like anyone else played it.",
        "I think Grandma gave it to me",
        "only because she wanted it out of the house.",
        "It was never special to me."
      ],
      "ending": "Mom said it was only because Grandma wanted it out of the house."
    },
    "father": {
      "lines": [
        "Your grandmother (Mom’s mom)",
        "gave it to us because she thought it would go well with our decor.",
        "We never played it.",
        "I think your other grandmother (my mom)",
        "always thought it was very fancy",
        "and told us she’d like to have it.",
        "I know it’s in her house,",
        "but I can’t quite remember where it is."
      ],
      "ending": "Dad said we never played the piano."
    }
  },
  "snoopy": {
    "mother": {
      "lines": [
        "They used to give out these plastic Snoopy toys at McDonald’s.",
        "We bought one each time you ate there.",
        "I always asked the staff for one, even when we didn’t buy a meal.",
        "Your dad and I were already together then,",
        "but I’m not sure if any of you had been born yet.",
        "Of the two of us, I was the one collecting them, really.",
        "I had this vision of putting them all on the shelves",
        "in the kids’ room.",
        "I have no idea where they are now."
      ],
      "ending": "Mom said she’s not sure if any of us had been born yet."
    },
    "father": {
      "lines": [
        "We used to collect these dolls from McDonald’s.",
        "They used to sit on the shelves,",
        "and later on they were in this huge pink box.",
        "You stopped playing with them at some point,",
        "and so we put them aside.",
        "I think you just ended up finding other toys that interested you more."
      ],
      "ending": "Dad said he thinks we found other toys we liked more."
    }
  },
  "bed": {
    "mother": {
      "lines": [
        "It was our first furniture,",
        "but not our first place.",
        "We had our first apartment while we were at university.",
        "I was already studying there.",
        "Your father joined me.",
        "He went there to study for his own reasons, though.",
        "I don’t think he chose the same place just to be with me.",
        "He was there because he wanted to be.",
        "I still like our furniture.",
        "I even made my current partner throw away his old furniture so I could keep mine."
      ],
      "ending": "Mom said he was there because he wanted to be."
    },
    "father": {
      "lines": [
        "It was Scandinavian furniture.",
        "No metal, just wood.",
        "High quality.",
        "We chose it together.",
        "I used to think it was very pretty,",
        "but I wouldn’t have chosen it again.",
        "My style has changed."
      ],
      "ending": "Dad said his style has changed."
    }
  },
  "clock": {
    "mother": {
      "lines": [
        "After two years of working at the Airports Authority,",
        "we got two free tickets.",
        "England was cold.",
        "Not the best weather.",
        "Your dad wanted to buy this clock.",
        "I don’t know why it interested him.",
        "It was Dad’s first time abroad.",
        "Not mine.",
        "The last time I was in London, I was fourteen.",
        "I was with your grandmother,",
        "and there was an explosion at Chernobyl.",
        "I could feel the panic.",
        "I didn’t understand much English at the time,",
        "but I knew enough to know what was going on."
      ],
      "ending": "Mom said she doesn’t know why it interested him."
    },
    "father": {
      "lines": [
        "I wanted to go there because",
        "I liked the cold,",
        "and I knew I’d love the museums.",
        "London Bridge, Big Ben, the Tower of London.",
        "I got this clock at the flea market on Petticoat Lane.",
        "It was given as a gift to a British officer serving in India during World War II.",
        "It has an engraving made just for him",
        "and a very special mechanism.",
        "It makes this Big Ben sound about once an hour.",
        "I packed it with blankets and sweaters, and it made it home just fine.",
        "I was so excited to fly for the first time.",
        "Mom said we got free tickets?",
        "I was the one who paid for them."
      ],
      "ending": "Dad said he liked that it was cold."
    }
  },
  "painting": {
    "mother": {
      "lines": [
        "It was during the holidays.",
        "We were visiting the art museum.",
        "The huge piece at the front was laid out on the floor.",
        "I remembered it from my childhood.",
        "They said they’d decided to put it back after all those years.",
        "The artist was there, and I was so excited because he was very well known.",
        "You went up to him to say you were an artist too and to ask for an autograph.",
        "He offered to sketch you instead.",
        "Your siblings asked to be next.",
        "I wanted the ground to swallow me up.",
        "Even after all that, he agreed.",
        "I wasn’t excited about you getting to experience it.",
        "I was excited for myself.",
        "I got mad when you took it."
      ],
      "ending": "Mom said she got mad when I took it."
    },
    "father": {
      "lines": [
        "I wasn’t there when you went to the museum.",
        "It was only later that you told me he was very happy to talk with you.",
        "He said you should keep these drawings because they’d be worth a lot of money one day.",
        "I still need to frame it properly for you.",
        "It’s in the library.",
        "No one knows about it.",
        "I’ll take care of it tomorrow.",
        "I know I’ve said it before, but I will."
      ],
      "ending": "Dad said he’ll take care of it tomorrow."
    }
  },
  "ring": {
    "mother": {
      "lines": [
        "I don’t remember where the box is.",
        "It was thirty years ago.",
        "Dad proposed to me during dinner at my parents’ place.",
        "Grandma and I had already talked about Dad and me getting married soon, and she was excited.",
        "I don’t remember much about myself.",
        "I don’t even remember who lived in the house at the time.",
        "I decided to take the good stuff from our marriage, so I had my ring made into a necklace.",
        "You might remember the one with the diamond.",
        "I used to wear it constantly."
      ],
      "ending": "Mom said she used to wear it constantly."
    },
    "father": {
      "lines": [
        "I worked at the airport at the time.",
        "I asked one of Mom’s friends to help me buy the ring.",
        "She was flying to Egypt.",
        "It was a very short trip.",
        "Only one week.",
        "I don’t remember what the ring looked like.",
        "I don’t remember where I proposed.",
        "Might have been during dinner",
        "at her parents’ place."
      ],
      "ending": "Dad said he doesn’t remember what the ring looked like."
    }
  }
};
