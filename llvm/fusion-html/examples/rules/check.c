#include "rule.h"
#include <assert.h>
#include <stdio.h>

static void example(void) {
    const int a[] = {3, -2, 0, 5};
    Env shared = {3, 0}, copy = shared;
    Rule gt = {above, &shared};
    Rule ge = {at_least, &shared};
    Rule separate = {above, &copy};
    const int x = collect(gt, a, 4);
    assert(shared.calls == 4 && copy.calls == 0);
    const int y = collect(ge, a, 4);
    assert(shared.calls == 8 && copy.calls == 0);
    shared.threshold = 0;
    const int z = collect(gt, a, 4);
    const int w = collect(separate, a, 4);
    assert(x == 5 && y == 8 && z == 8 && w == 5);
    assert(shared.calls == 12 && copy.calls == 4);
    printf("sums %d %d %d %d, calls %u %u\n", x, y, z, w, shared.calls, copy.calls);
}

static void check(const int *a, int n) {
    for (int k = -2; k <= 5; ++k) {
        int gt = 0, ge = 0;
        for (int i = n; i > 0; --i) {
            const int x = a[i - 1];
            gt += x > k ? x : 0;
            ge += x >= k ? x : 0;
        }
        Env e = {k, 0};
        const int x = collect((Rule){above, &e}, a, n);
        const int y = collect((Rule){at_least, &e}, a, n);
        assert(e.calls == 2u * (unsigned)n && x == gt && y == ge);
        if (k == 0) assert(positive(a, n) == gt);
    }
}

int main(void) {
    example();
    check(NULL, 0);
    const int ten[] = {3, -2, 0, 5, 4, 7, -1, 6, 2, -9};
    /* The two 4-lane loads in the guide start at length 8. */
    assert(positive(ten, 7) == 19);
    assert(positive(ten, 8) == 25);
    assert(positive(ten, 10) == 27);
    int twice[16];
    for (int i = 0; i < 16; ++i) twice[i] = ten[i % 8];
    assert(positive(twice, 16) == 50);
    check(ten, 10);
    const int items[] = {-2, 0, 3, 5};
    int a[65], cases = 0;
    for (int n = 0, limit = 1; n <= 6; ++n, limit *= 4) {
        for (int mask = 0; mask < limit; ++mask) {
            int bits = mask;
            for (int i = 0; i < n; ++i, bits /= 4) a[i] = items[bits % 4];
            check(a, n);
            ++cases;
        }
    }
    for (int i = 0; i < 65; ++i) a[i] = (i * 7) % 13 - 5;
    for (int n = 0; n <= 65; ++n) check(a, n);
    assert(cases == 5461);
    printf("%d short arrays, empty null input, ten items and 66 prefixes passed\n", cases);
}
