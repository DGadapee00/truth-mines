r"""THROWAWAY SPIKE. The notebook of the shore: one page for each place, added when you have finished it there.

says: what it comes to. steps: the argument, one small step at a time. stew: questions to sit with, each with its answer.
Between $ signs is LaTeX; pages() turns it into MathML, which the browser sets itself. All of it is a draft until a person has read it.
The formal statement, and how deep it lies, come from data/graph.json and are never written here. test_numbers() checks the arithmetic."""
import html, math, re
from latex2mathml.converter import convert

B = {}
B['bridges'] = dict(says="A walk can cross every bridge exactly once only if at most two places have an odd number of bridges.", steps=[
    "Forget the map. All that matters is which lands each bridge joins. So draw every land as a dot, and every bridge as a line.",
    "Suppose there is a walk that uses every line once. Each time it passes through a dot, it uses up two lines there: one to come in, one to go out.",
    "So at any dot where the walk neither starts nor ends, the number of lines is even.",
    "A walk has only one start and one end. So at most two dots can have an odd number of lines.",
    "In Königsberg the numbers are $5, 3, 3, 3$. All four are odd. So there is no such walk, and no one will ever find one."], stew=[
    ("Build one more bridge, anywhere you like, between two of the lands. Can you do the walk now?", "Yes, wherever you put it. The two lands it joins become even, and two odd ones are left: start at one, and end at the other."),
    ("Could a town have exactly one land with an odd number of bridges?", "Never. Add up the numbers at every land, and you have counted each bridge twice, once at each end. So the total is even, and the odd ones must come in pairs."),
    ("Draw a square with both its diagonals, without lifting the pen and without going over a line twice. Now add a roof on top of the square, and try again.", "The square with diagonals cannot be drawn: all four corners have 3 lines. With the roof, the two upper corners have 4 and the peak has 2, so only the two lower corners are odd. Start at one of those.")])
B['sieve'] = dict(says="However far you count, there is a prime farther on.", steps=[
    "Choose any number $N$, as large as you like. We will find a prime beyond it.",
    "Multiply together every number up to $N$, and add 1: $$N! + 1 = 1 \\cdot 2 \\cdot 3 \\cdots N + 1$$",
    "Divide that by $2$, or by $3$, or by anything up to $N$. Each of them goes into $N!$ exactly, so the remainder is always $1$. None of them divides it.",
    "But every number above 1 has a prime that divides it: take the smallest thing above 1 that goes into it. If that could be split, there would be a smaller one.",
    "So some prime divides $N! + 1$, and it is not one of the numbers up to $N$. It lies beyond.",
    "$N$ was anything at all. So the primes never run out."], stew=[
    ("Is $N! + 1$ always a prime itself?", "No. $4! + 1 = 25 = 5 \\cdot 5$. The argument only says that its prime parts are new ones. Here the new one is 5."),
    ("Four strikes were enough for the numbers up to 100. How many would you need up to 400?", "Eight: by $2, 3, 5, 7, 11, 13, 17, 19$. If a number up to 400 splits in two, one of the parts is at most 20."),
    ("The primes never end. Even so, can you find a hundred numbers in a row with no prime among them?", "Yes. Start at $101! + 2$. It is a multiple of 2, the next is a multiple of 3, and so on, up to $101! + 101$, a multiple of 101. That is a hundred in a row.")])
B['sky'] = dict(says="No list, even an endless one, holds every way of choosing. There are more ways to choose from a collection than there are things in it.", steps=[
    "Take any collection $A$. A choice from it is just some of its members: a sky is a choice of which lights to turn on.",
    "Suppose someone hands each member $x$ of $A$ a choice of its own, $F(x)$, and claims that every choice has been handed out.",
    "Now build one choice yourself. Go through the members, and take $x$ exactly when $x$ is not in its own choice: $$D = \\{\\, x \\in A : x \\notin F(x) \\,\\}$$",
    "Could $D$ be the one handed to some member $d$? Then $D = F(d)$. Ask one question: is $d$ in $D$?",
    "If it is, then by the rule for $D$ it is not in $F(d)$. But $F(d)$ is $D$. So it is not.",
    "If it is not, then it is missing from $F(d)$, and the rule says to take it. So it is.",
    "Neither can be. So $D$ was handed to nobody, and the claim was false, whatever $F$ was."], stew=[
    ("If a collection has $n$ members, how many choices are there?", "$2^n$, since each member is either in or out. And $2^n$ is always more than $n$. The argument above says that this goes on being true past the end of counting."),
    ("There are endlessly many fractions between any two whole numbers. So are there more fractions than counting numbers?", "No! You can list them. Take the fractions $p/q$ above zero in order of $p + q$: first $1/1$, then $1/2, 2/1$, then $1/3, 3/1$, and so on. Each has its place in the line."),
    ("Is there a largest endlessness?", "No. Whatever collection you hold, the collection of all choices from it is larger. The ladder has no top.")])
B['lights'] = dict(says="One, and a quarter, and a ninth, and so on forever, comes to pi squared over 6.", steps=[
    "A light at distance $d$ reaches you with brightness $1/d^2$. So we want the light from lamps at distances $1, 2, 3, \\ldots$ along a line. Call it $S$.",
    "First, a fact about right triangles. If the short sides are $a$ and $b$, and $h$ is the height onto the long side, then $$\\frac{1}{h^2} = \\frac{1}{a^2} + \\frac{1}{b^2}$$",
    "Why? The area, counted twice, is both $ab$ and $ch$, where $c$ is the long side. So $\\frac{1}{h^2} = \\frac{c^2}{a^2b^2} = \\frac{a^2 + b^2}{a^2b^2}$, and that is the sum on the right.",
    "So one lamp at the foot of the height can be traded for two lamps, at the far ends of the long side, and you would never notice.",
    "Now stand on the edge of a round lake, $2$ steps around, with one lamp straight across. It is $2/\\pi$ away, so its brightness is $\\frac{\\pi^2}{4}$.",
    "Double the lake, and trade the lamp for two. Double it again, and trade each for two more. The total never changes. The lamps are always $2$ steps apart along the edge, the nearest $1$ step from you.",
    "As the lake grows, its edge straightens. In the end you stand on a straight line, with lamps at $1, 3, 5, \\ldots$ on both sides, and all of them together still give $\\frac{\\pi^2}{4}$.",
    "Take only one side: $$1 + \\frac{1}{9} + \\frac{1}{25} + \\cdots = \\frac{\\pi^2}{8}$$",
    "Those are the odd ones. The even ones, $\\frac{1}{4} + \\frac{1}{16} + \\frac{1}{36} + \\cdots$, are the whole sum with every term divided by 4. So they make $\\frac{S}{4}$.",
    "Take the even ones from the whole, and the odd ones are left: $S - \\frac{S}{4} = \\frac{\\pi^2}{8}$. That is, $\\frac{3}{4} S = \\frac{\\pi^2}{8}$.",
    "Multiply both sides by $\\frac{4}{3}$: $$S = \\frac{\\pi^2}{6}$$"], stew=[
    ("Forget pi. Can you see simply that the sum can never pass 2?", "For $n$ above 1, $\\frac{1}{n^2}$ is less than $\\frac{1}{(n-1)n}$, and that is $\\frac{1}{n-1} - \\frac{1}{n}$. Add those up, and everything cancels but the first: at most $1$. With the $1$ we began with, at most 2."),
    ("What about $1 + \\frac{1}{2} + \\frac{1}{3} + \\frac{1}{4} + \\cdots$, without the squares?", "It goes past everything. Group it: $\\frac{1}{3} + \\frac{1}{4}$ is more than $\\frac{1}{2}$. The next four are more than $\\frac{1}{2}$. The next eight as well. You can add as many halves as you like."),
    ("One step above was a leap: the edge of the lake straightens, and the light does not change on the way. What would you want to check?", "That the far lamps cannot matter much, however many there are. The lamps beyond some distance stay under a total that shrinks to nothing as the distance grows, the same for every lake. With that, the leap is safe. The record proves the sum by another route, with cotangents.")])
B['turn'] = dict(says="Growth that always pushes sideways goes round in a circle. After pi, it is halfway round.", steps=[
    "The number $e$ belongs to growth that feeds on itself: $e^{x}$ is where you are after time $x$, if you start at 1 and your speed always equals your size.",
    "Multiplying by $i$ is a quarter turn. Do it twice and you face backwards: that is all $i^2 = -1$ says.",
    "Now let the growth be $e^{i\\theta}$. Your speed is $i$ times where you are. So it is as large as your distance from the centre, but it points a quarter turn away: straight sideways.",
    "If you only ever move sideways, your distance from the centre never changes. You began at distance 1, so you stay on the circle of radius 1.",
    "And your speed is always 1. So after time $\\theta$ you have walked exactly $\\theta$ along the circle: $$e^{i\\theta} = \\cos\\theta + i\\sin\\theta$$",
    "Half of that circle is $\\pi$ long, and halfway round from $1$ is $-1$: $$e^{i\\pi} = -1$$"], stew=[
    ("Where are you at $e^{2\\pi i}$? And at $e^{i\\pi/2}$?", "At $1$, home again after a full turn. And at $i$, a quarter of the way."),
    ("What is $i^i$? It looks like nonsense.", "$i$ is $e^{i\\pi/2}$. Raise that to the power $i$, and the exponent becomes $i \\cdot i \\cdot \\frac{\\pi}{2} = -\\frac{\\pi}{2}$. So one value of $i^i$ is $e^{-\\pi/2}$, about $0.208$: a plain real number."),
    ("Turning by $a$ and then by $b$ is turning by $a + b$. Write that with $e$, multiply it out, and see what falls out.", "$(\\cos a + i\\sin a)(\\cos b + i\\sin b)$ has the real part $\\cos a \\cos b - \\sin a \\sin b$. So that is $\\cos(a+b)$. The part with $i$ gives $\\sin(a+b) = \\sin a\\cos b + \\cos a\\sin b$. You never need to memorise them again.")])
B['still'] = dict(says="Every equation built from powers of z has an answer, once numbers are allowed to turn.", steps=[
    "Take any such expression, say $p(z) = z^n + \\cdots + c$, with $n$ at least 1. We want a $z$ with $p(z) = 0$. If $c$ is $0$, then $z = 0$ will do, so suppose it is not.",
    "Let $z$ walk once round a circle about zero, and watch where $p(z)$ goes. It traces a closed curve. Count how many times that curve goes round zero.",
    "If the circle is tiny, $p(z)$ hardly leaves $c$. A small loop beside zero goes round it $0$ times.",
    "If the circle is huge, $z^n$ outweighs everything else. While $z$ goes round once, $z^n$ goes round $n$ times, and the rest is too small to undo a single turn. So the count is $n$.",
    "Now let the circle grow slowly from tiny to huge. The curve bends and stretches, without ever tearing.",
    "The count is a whole number, so it cannot slide from $0$ to $n$. It can only jump, and only when the curve passes right through zero.",
    "It has to jump somewhere. At that moment some $z$ on the circle has $p(z) = 0$."], stew=[
    ("What are the answers to $z^2 + 1 = 0$? And to $z^3 = 1$?", "$i$ and $-i$. And three of them, evenly spaced round the circle: $1$, and $\\frac{-1 \\pm i\\sqrt{3}}{2}$."),
    ("There is always one answer. How many are there altogether?", "$n$, if you count repeats. If $r$ is an answer, $p(z)$ can be divided by $z - r$, which leaves an expression one power lower. That one has an answer too. Go on until nothing is left."),
    ("Where would the argument break if $z$ could only be an ordinary number on the line?", "There would be no circle to walk round, so nothing to count. $z^2 + 1$ simply stays above zero. It takes a second direction for the curve to be forced across.")])
B['stars'] = dict(says="Enough of anything, however it is mixed, must contain a pattern.", steps=[
    "Six stars, each pair joined by a thread of gold or blue. We will find three stars joined all in one colour.",
    "Pick any star. Five threads leave it, in two colours. So at least three of them share a colour. Say gold.",
    "Look at the three stars at the other ends of those threads. Call them $A$, $B$ and $C$.",
    "If any two of them are joined by gold, those two and your first star make a gold triangle.",
    "If none are, then $A$, $B$ and $C$ are all joined by blue, and that is a blue triangle.",
    "Either way, there it is. Nobody can colour the threads to avoid it.",
    "Ramsey's theorem says this of every size. For any pattern you ask for, and any number of colours, there is a crowd large enough to force it."], stew=[
    ("With five stars it can be avoided. How?", "Put them in a ring. Gold between neighbours, blue between the others. Neither the pentagon nor the star inside it has a triangle in it."),
    ("Now three colours: gold, blue and rose. Show that 17 stars must have a triangle of one colour.", "Pick a star. Its 16 threads come in three colours, so at least 6 share one, say gold. If any two of those six stars are joined by gold, you have it. If not, those six use only two colours, and you already know about six stars and two colours."),
    ("How many stars force <i>five</i> that are all joined in one colour?", "Nobody knows. It is at least 43 and at most 46. There are too many ways of colouring to try them all, and no one has thought of something clever enough. For four, it is 18.")])
B['ring'] = dict(says="A prime that is one more than a multiple of four is always the sum of two squares.", steps=[
    "First, who cannot be caught. Divide a square by 4: an even one leaves $0$, and an odd one leaves $1$. So two squares together leave $0$, $1$ or $2$, and never $3$. The primes $3, 7, 11, 19, \\ldots$ are out.",
    "Now let $p$ be a prime that leaves $1$. For such a prime there is a number $x$ for which $x^2 + 1$ is a multiple of $p$. (For $13$, take $x = 5$: $26$ is twice $13$. We take this fact as given here. The second question below shows where it comes from.)",
    "Look at all the numbers $a - xb$, where $a$ and $b$ run over the whole numbers from $0$ up to $\\sqrt{p}$. That is more than $p$ pairs.",
    "There are only $p$ possible remainders after dividing by $p$. So two different pairs leave the same one. Subtract one pair from the other.",
    "Now you have whole numbers $a$ and $b$, not both zero, each smaller than $\\sqrt{p}$ in size, and $a - xb$ is a multiple of $p$.",
    "So $a$ and $xb$ leave the same remainder, and so do $a^2$ and $x^2b^2$. But $x^2$ behaves like $-1$. So $a^2 + b^2$ is a multiple of $p$.",
    "How large is it? Each square is below $p$, so the sum is below $2p$, and it is not zero. The only multiple of $p$ in between is $p$ itself: $$a^2 + b^2 = p$$"], stew=[
    ("Find the two squares for $29$, for $97$, and for $101$.", "$25 + 4$, and $81 + 16$, and $100 + 1$."),
    ("Where does $x$ come from? Wilson's theorem says that $1 \\cdot 2 \\cdots (p-1)$ is one less than a multiple of $p$. Pair the first factor with the last, the second with the one before it, and so on.", "Each pair is $k(p - k)$, which behaves like $-k^2$. There are $\\frac{p-1}{2}$ pairs, and that is even when $p$ leaves $1$, so the minus signs cancel. What is left is a square that behaves like $-1$. So $x = 1 \\cdot 2 \\cdots \\frac{p-1}{2}$ will do."),
    ("$5$ and $13$ can both be caught. What about $5 \\cdot 13 = 65$?", "Twice over: $64 + 1$ and $49 + 16$. In general $$(a^2 + b^2)(c^2 + d^2)$$ $$= (ac - bd)^2 + (ad + bc)^2$$ Multiply it out, or see it as two turning numbers multiplied.")])
B['squares'] = dict(says="No fraction, multiplied by itself, makes 2.", steps=[
    "Suppose one did: $\\frac{a}{b} \\cdot \\frac{a}{b} = 2$. Then $a^2 = 2b^2$, with $a$ and $b$ whole. Of all such pairs, take the smallest.",
    "As a picture: two squares of side $b$ hold exactly as much as one square of side $a$.",
    "Put the two small squares in opposite corners of the large one. They overlap in the middle, and two corners stay bare.",
    "Measure. The overlap is a square of side $2b - a$. Each bare corner is a square of side $a - b$.",
    "The small squares were to fill the large one exactly. So what is counted twice must make up for what is missed: $$(2b - a)^2 = 2(a - b)^2$$",
    "There is another pair of whole numbers that does the same. And it is smaller, since $a$ lies between $b$ and $2b$.",
    "But we had taken the smallest. So there never was such a pair."], stew=[
    ("Check that last equation without the picture.", "Multiply out both sides and subtract: $(2b-a)^2 - 2(a-b)^2 = 2b^2 - a^2$. And that is $0$, because $a^2 = 2b^2$."),
    ("Run the picture backwards. From $a$ and $b$, make $a + 2b$ and $a + b$. Start at $1$ and $1$, and go on.", "$\\frac{3}{2}, \\frac{7}{5}, \\frac{17}{12}, \\frac{41}{29}, \\frac{99}{70}$: the near misses. Each time, $a^2 - 2b^2$ only changes its sign. It starts at $-1$, so it is out by one forever, while the numbers grow. That is why the fractions creep up on the square root."),
    ("$\\sqrt{2}$ is not a fraction. Could such a number, raised to the power of such a number, be one?", "Yes, and you can know it without knowing which. Let $x = \\sqrt{2}^{\\sqrt{2}}$. If $x$ is a fraction, you are done. If it is not, then $x^{\\sqrt{2}} = \\sqrt{2}^{\\,2} = 2$, and you are done.")])
B['cut'] = dict(says="To find the largest measure two numbers share, keep taking the smaller from the larger.", steps=[
    "Take two whole numbers, $a$ and $b$, with $a$ the larger. Suppose $d$ measures both, so $a$ and $b$ are both multiples of $d$.",
    "Then $a - b$ is a multiple of $d$ as well. So $d$ also measures the pair $a - b$ and $b$.",
    "And backwards: whatever measures $a - b$ and $b$ measures their sum, which is $a$.",
    "So the two pairs have exactly the same shared measures. In particular, the same largest one: $$\\gcd(a, b) = \\gcd(a - b,\\, b)$$",
    "That is one cut. Cut again and again. The numbers shrink each time, and they are whole, so it has to end, and it ends when nothing is left.",
    "The side of the last square measures itself, and nothing larger does. So it is the answer, and it was the answer all along."], stew=[
    ("Find the largest number that goes into both $1071$ and $462$.", "$21$. Take $462$ away twice, and $147$ is left. Take $147$ from $462$ three times, and $21$ is left. And $21$ goes into $147$ exactly seven times."),
    ("You have a jug of 5 litres, a jug of 3, and a river. Can you measure exactly 4?", "Yes: $4 = 3 \\cdot 3 - 5$. Pour three jugs of 3 into the 5, and empty it once when it is full. Four litres are left. Since the largest shared measure of 5 and 3 is 1, you can make any amount, and that is Bézout's identity."),
    ("Solve $x = 1 + \\frac{1}{x}$.", "Multiply by $x$: $x^2 = x + 1$. The answer above zero is $\\frac{1 + \\sqrt{5}}{2}$, about $1.618$. And $34$ by $21$ was so slow to cut because it is almost this shape: $\\frac{34}{21}$ is $1.619$.")])
B['falling'] = dict(says="Multiplying out a power is counting paths.", steps=[
    "Write $(a + b)^n$ in full. It is $n$ brackets, side by side: $(a+b)(a+b)\\cdots(a+b)$.",
    "To multiply them out, take one letter from each bracket, in every possible way, and add up the results. Each way is a path: left for $a$, right for $b$.",
    "If a path takes $b$ exactly $k$ times, it gives $a^{n-k}b^k$, whatever the order.",
    "So all that remains is to count the paths with $k$ turns to the right. That number is written $\\binom{n}{k}$.",
    "The last step into a place comes from above on the left, or from above on the right. So $$\\binom{n}{k} = \\binom{n-1}{k-1} + \\binom{n-1}{k}$$",
    "Now add up all the places in the row: $$(a+b)^n = \\sum_{k=0}^{n} \\binom{n}{k}\\, a^{n-k} b^k$$"], stew=[
    ("What does each row add up to? Can you see it without adding?", "$2^n$. Put $a = 1$ and $b = 1$. Or: every path of $n$ turns ends somewhere in the row, and there are $2^n$ paths."),
    ("$11^2 = 121$, $11^3 = 1331$, $11^4 = 14641$. Those are rows of the triangle. Why? And why does it seem to stop at $11^5 = 161051$?", "$11$ is $10 + 1$, so put $a = 10$ and $b = 1$: the digits are the row. It never really stops. The next row is $1, 5, 10, 10, 5, 1$, and the tens have to be carried."),
    ("Toss a coin 100 times. How likely are exactly 50 heads?", "$\\binom{100}{50} / 2^{100}$, which is about $0.08$. The most likely result of all, and still it happens only one time in twelve or so.")])
B['necklace'] = dict(says="If p is a prime, then p always divides a to the power p, less a.", steps=[
    "String $p$ beads in a ring, each in one of $a$ colours. There are $a^p$ ways.",
    "Turn a necklace one place at a time. Let $d$ be the least number of turns that makes it look as it did.",
    "After $p$ turns it is surely back. So $d$ goes into $p$ exactly. If something were left over, that many turns would bring it back too, and they would be fewer than $d$.",
    "But $p$ is prime. So $d$ is $1$ or $p$.",
    "If $d = 1$, each bead is the same as its neighbour, so the whole ring is one colour. There are $a$ of those.",
    "All the others come in families of exactly $p$. So their number, $a^p - a$, is a multiple of $p$."], stew=[
    ("101 is prime. What is left when you divide $2^{100}$ by 101?", "$1$. We know that $101$ divides $2^{101} - 2$, which is $2(2^{100} - 1)$. It does not divide $2$, so it must divide $2^{100} - 1$. You have just worked with a number of 31 digits in your head."),
    ("How many really different necklaces of 7 beads are there in three colours, if turning one does not make it new?", "$\\frac{3^7 - 3}{7} + 3 = 312 + 3 = 315$. Families of seven, and three plain ones."),
    ("If $n$ divides $2^n - 2$, must $n$ be a prime?", "Almost, but no. The first exception is $341 = 11 \\cdot 31$. It works because $2^{10} = 1024$ is one more than $3 \\cdot 341$. So the law can prove that a number is <i>not</i> prime, but it cannot by itself prove that it is.")])
B['sweep'] = dict(says="Every right triangle with whole sides comes from one line, turning about one point.", steps=[
    "We want $a^2 + b^2 = c^2$. Divide by $c^2$, and call $x = a/c$ and $y = b/c$: $$x^2 + y^2 = 1$$ So we look for points on the circle where both coordinates are fractions.",
    "One is easy: $(-1, 0)$. Draw a line through it with slope $t$. Its equation is $y = t(x + 1)$.",
    "Where else does it meet the circle? Put that $y$ in: $x^2 + t^2(x+1)^2 = 1$.",
    "Move the $1$ over, and split $x^2 - 1$ into $(x-1)(x+1)$: $$(x + 1)\\bigl(x - 1 + t^2(x + 1)\\bigr) = 0$$",
    "The first factor is the point we already had. The second is the new one. Solve it for $x$, and then find $y$: $$x = \\frac{1 - t^2}{1 + t^2}, \\quad y = \\frac{2t}{1 + t^2}$$",
    "If $t$ is a fraction, so are both of these. And backwards: $t = \\frac{y}{x+1}$, so if $x$ and $y$ are fractions, so is $t$. Nothing is missed.",
    "Write $t = \\frac{n}{m}$ and clear the fractions: $$a = m^2 - n^2, \\quad b = 2mn$$ $$c = m^2 + n^2$$ Those, and their multiples, are all of them."], stew=[
    ("What do $m = 5$ and $n = 2$ give? What about $m = 10$ and $n = 1$?", "$21, 20, 29$. And $99, 20, 101$."),
    ("In every such triangle, one of the two short sides is a multiple of 3. Why?", "Divide a square by 3, and what is left is $0$ or $1$. If neither short side were a multiple of 3, their squares would leave $1 + 1 = 2$ together. But the square on the long side cannot leave 2."),
    ("Try the same trick on $x^2 + y^2 = 3$. What goes wrong?", "There is no point to begin from. If $a^2 + b^2 = 3c^2$, then $a$ and $b$ must both be multiples of 3, as above. Then so is $c$. Divide them all by 3, and begin again, forever. Whole numbers cannot shrink forever.")])
B['rising'] = dict(says="The steepness of what has gathered is the stream that fills it.", steps=[
    "Let $F(t)$ be how fast the light flows at time $t$, and let $G(x)$ be how much has gathered by time $x$. That is the area under the lower curve: $$G(x) = \\int_0^x F(t)\\,dt$$",
    "How steep is $G$ at $x$? Go a little farther, by $h$, and see how much it rises: $G(x+h) - G(x)$.",
    "That rise is the area of one thin strip, $h$ wide.",
    "The strip is at least $h$ times its lowest height, and at most $h$ times its greatest height.",
    "Divide by $h$. So the steepness over that step lies between the lowest and the greatest height of $F$ on the strip.",
    "Now let $h$ shrink. If $F$ has no jump at $x$, its lowest and its greatest height over the strip both close in on $F(x)$, and what lies between them has nowhere else to go: $$G'(x) = F(x)$$"], stew=[
    ("Let the stream be $F(t) = 2t$. Find $G(x)$ from the area, then check its slope.", "The area is a triangle, $x$ wide and $2x$ high, so $G(x) = x^2$. Its slope is $2x$, as promised."),
    ("The volume of a ball is $\\frac{4}{3}\\pi r^3$, and its surface is $4\\pi r^2$, which is the slope of the volume. Is that luck?", "No. Let the ball grow by a thin skin, $h$ thick. The volume it gains is about the surface times $h$. A ball is all its skins, gathered."),
    ("Suppose the stream can also run backwards, below zero. Where is the most gathered?", "Where the stream crosses from forwards to backwards. Until then it adds, and after that it takes away. So at the top of a smooth hill, the slope is zero, and finding the best of anything becomes solving an equation.")])
B['room'] = dict(says="With 23 people, it is more likely than not that two share a birthday.", steps=[
    "Turn the question round: how likely is it that nobody shares? Let them come in one by one, with every day equally likely.",
    "The first can have any day. The second must miss one day: $\\frac{364}{365}$. The third must miss two: $\\frac{363}{365}$. And so on.",
    "All of that has to happen, so multiply. With 23 people the last must miss 22 days: $$\\frac{365}{365} \\cdot \\frac{364}{365} \\cdot \\frac{363}{365} \\cdots \\frac{343}{365}$$",
    "Is that below one half? You could multiply it out, and get $0.4927$. But there is a way to see it. For every $x$, it is true that $1 - x \\le e^{-x}$.",
    "Each factor is $1 - \\frac{k}{365}$, so it is at most $e^{-k/365}$. Multiplying powers of $e$ adds what is in them: $$1 + 2 + 3 + \\cdots + 22 = 253$$",
    "So the chance that nobody shares is at most $e^{-253/365}$.",
    "And $\\frac{253}{365}$ is $0.69315\\ldots$, a hair above $\\ln 2 = 0.693147\\ldots$. So the chance is below $e^{-\\ln 2}$, and that is exactly one half. It could hardly be closer."], stew=[
    ("What does 253 count?", "The pairs. Among 23 people there are $\\frac{23 \\cdot 22}{2} = 253$ pairs, and each is a chance of its own."),
    ("How many people must be there, before it is more likely than not that someone has <i>your</i> birthday?", "253, besides you. They each miss your day with chance $\\frac{364}{365}$, and it takes 253 of those to fall below one half. That is the same number, and nearly for the same reason: 253 chances of one in 365."),
    ("On a planet with a year of 100 days, how many people would it take?", "13. In general it is about $1.2$ times the square root of the number of days. That is why 23 feels so small: the square root of a large number is small.")])
B['far'] = dict(says="Up to x, there are about x divided by ln x primes, and the farther you go, the truer it is.", steps=[
    "The full proof is long, and one of the deepest in the record. But you already have what you need to prove something close to it. Here is that.",
    "Go back to the falling light, and take the middle number of row $2n$: $$\\binom{2n}{n} = \\frac{(2n)!}{n!\\, n!}$$ The whole row adds up to $2^{2n} = 4^n$, so this one number is below $4^n$.",
    "Take any prime $p$ between $n$ and $2n$. It divides the top, since it is one of the factors of $(2n)!$. It does not divide the bottom, where every factor is smaller than $p$.",
    "So every prime between $n$ and $2n$ divides that middle number. Then all of them multiplied together divide it too. So their product is below $4^n$.",
    "Each of those primes is larger than $n$. If there are $m$ of them, their product is larger than $n^m$. So $$n^m < 4^n$$",
    "Take the logarithm of both sides: $m \\ln n < n \\ln 4$. That is, $$m < 1.39 \\cdot \\frac{n}{\\ln n}$$",
    "So the primes between $n$ and $2n$ have to thin out, at least as fast as $\\frac{n}{\\ln n}$, up to that $1.39$. The shape was in the falling light all along.",
    "To bring the $1.39$ down to exactly $1$, from above and below, took until 1896. Jacques Hadamard and Charles de la Vallée Poussin did it in the same year, with the numbers that turn."], stew=[
    ("Pick a random number of 100 digits. About how likely is it to be prime?", "About one in 230, since $\\ln 10^{100}$ is $230$. Skip the even ones, and it is one in 115. That is why computers can find huge primes by simply trying, and why there are secrets on the internet."),
    ("The gaps between primes grow like $\\ln x$ on average. Can you find a gap as long as you like?", "Yes. You have done it, on the page about the sieve: a hundred in a row with no prime among them. The average says nothing about any one gap."),
    ("$11$ and $13$. $17$ and $19$. $10{,}007$ and $10{,}009$. Do primes only two apart go on forever?", "Nobody knows. Almost everyone believes so. In 2013 Yitang Zhang proved that some gap below 70 million comes back forever. Since then, others have brought it down to 246. The last step, to 2, is still out there, in the dark.")])


def tex(s):
    def one(m, block):
        out = convert(m, display='block' if block else 'inline')
        out = re.sub(r'<mi>([A-Za-z])</mi>', r'<mi class="v">\1</mi>', out)
        return out.replace(' xmlns="http://www.w3.org/1998/Math/MathML"', '')
    parts = re.split(r'(\$\$.+?\$\$|\$.+?\$)', s)
    return ''.join(one(p[2:-2], True) if p.startswith('$$') else one(p[1:-1], False) if p.startswith('$') else p for p in parts)


def rows(s):  # a long statement, broken before its arrows and its 'and's, wherever no brace is open
    out, deep, start = [], 0, 0
    for i, c in enumerate(s):
        deep += (c == '{') - (c == '}')
        if deep == 0 and i - start > 24 and any(s.startswith(w, i) for w in (r'\to \exists', r'\to \forall', r'\leftrightarrow ', r'\land C', r'\land \tbinom', r'\exists c')):
            out.append(s[start:i]); start = i
    return out + [s[start:]]


def pages(places, nodes):
    out = {}
    for name, _, label, _ in places:
        n, b = nodes[label], B[name]
        shown = n['display'].replace('K\\"onigsberg', 'Königsberg') if n['display_reviewed'] else ''
        lines = [shown] if len(shown) < 64 else rows(shown)
        out[name] = {'says': b['says'], 'steps': [tex(s) for s in b['steps']], 'stew': [[tex(q), tex(a)] for q, a in b['stew']],
                     'shown': ''.join(tex('$$' + x + '$$') for x in lines) if shown else '', 'source': html.escape(n['source']), 'label': label, 'depth': n['depth']}
    return out


def test_numbers():
    prime = lambda n: n > 1 and all(n % d for d in range(2, int(n ** .5) + 1))
    miss = lambda k, days: math.prod((days - i) / days for i in range(k))
    assert math.factorial(4) + 1 == 25 and [p for p in range(21) if prime(p)] == [2, 3, 5, 7, 11, 13, 17, 19]
    assert all(any((math.factorial(101) + k) % d == 0 for d in range(2, 102)) for k in range(2, 102))
    assert abs(sum(1 / k ** 2 for k in range(1, 200000)) - math.pi ** 2 / 6) < 1e-5 and abs((1j ** 1j).real - .208) < 1e-3
    assert (29, 97, 101) == (25 + 4, 81 + 16, 100 + 1) and 64 + 1 == 49 + 16 == 65 and math.factorial(6) % 13 in (5, 8)
    for p in filter(prime, range(5, 400)):
        two = any(math.isqrt(p - a * a) ** 2 == p - a * a for a in range(1, math.isqrt(p) + 1))
        assert two == (p % 4 == 1) and (p % 4 == 3 or (math.factorial((p - 1) // 2) ** 2 + 1) % p == 0)
    a, b = 1, 1; near = []
    for _ in range(5):
        a, b = a + 2 * b, a + b; near.append((a, b)); assert abs(a * a - 2 * b * b) == 1
    assert near == [(3, 2), (7, 5), (17, 12), (41, 29), (99, 70)]
    assert math.gcd(1071, 462) == 21 and 1071 - 2 * 462 == 147 and 462 - 3 * 147 == 21 and round(34 / 21, 3) == 1.619
    assert 11 ** 4 == 14641 and 11 ** 5 == 161051 and .0795 < math.comb(100, 50) / 2 ** 100 < .0797
    assert pow(2, 100, 101) == 1 and len(str(2 ** 100)) == 31 and (3 ** 7 - 3) // 7 + 3 == 315
    assert min(n for n in range(2, 400) if not prime(n) and (2 ** n - 2) % n == 0) == 341 and 1024 == 3 * 341 + 1
    trip = lambda m, n: (m * m - n * n, 2 * m * n, m * m + n * n)
    assert trip(5, 2) == (21, 20, 29) and trip(10, 1) == (99, 20, 101)
    assert round(miss(23, 365), 4) == .4927 and miss(22, 365) > .5 and sum(range(23)) == 253 and 253 / 365 > math.log(2) and str(253 / 365)[:7] == '0.69315'
    assert miss(13, 100) < .5 < miss(12, 100) and (364 / 365) ** 253 < .5 < (364 / 365) ** 252
    assert 230 < math.log(10) * 100 < 231 and prime(10007) and prime(10009) and math.log(4) < 1.39
    for n in range(2, 200):
        assert math.prod(p for p in range(n + 1, 2 * n + 1) if prime(p)) <= math.comb(2 * n, n) < 4 ** n
