#include "visit.h"
#include <assert.h>
#include <stddef.h>
#include <stdio.h>

// Independent check. With m deposits, the initial balance is counted m
// times. Each deposit is counted once for itself and once for each later one.
static int check(const struct Item *a, int n, int start, int report) {
    int moves[4], m = 0, total = start;
    for (int i = 0; i < n; ++i) {
        int v = a[i].value;
        if (v <= 0 || a[i].count <= 0) continue;
        moves[m] = v * v + 2 * v + 1;
        total += moves[m++];
    }
    int expected = m * start;
    for (int j = 0; j < m; ++j) expected += (m - j) * moves[j];

    struct Counter counter = {start, 0};
    const struct Action action = {deposit, &counter};
    int result = visit(a, 0, n, &action);
    if (report)
        printf("start=%d  calls=%d  total=%d  result=%d\n",
               start, counter.calls, counter.total, result);
    assert(counter.calls == m && counter.total == total && result == expected);
    return result;
}

int main(void) {
    const struct Item sample[] = {{'A', 3, 1}, {'B', -2, 1}, {'C', 4, 0}, {'D', 5, 1}};
    printf("Item: size=%zu  value=%zu  count=%zu\n", sizeof(struct Item),
           offsetof(struct Item, value), offsetof(struct Item, count));
    assert(check(sample, 4, 0, 1) == 68);
    assert(check(sample, 4, 10, 1) == 88);
    const struct Item swapped[] = {sample[3], sample[1], sample[2], sample[0]};
    assert(check(swapped, 4, 0, 0) == 88);
    assert(visit(NULL, 0, 0, NULL) == 0);
    const int values[] = {-2, 0, 3, 4, 5};
    struct Item a[4];
    int cases = 0;
    for (int n = 0, limit = 1; n <= 4; ++n, limit *= 10) {
        for (int seq = 0; seq < limit; ++seq) {
            int k = seq;
            for (int i = 0; i < n; ++i, k /= 10)
                a[i] = (struct Item){'X', values[(k % 10) / 2], (short)(k % 2)};
            check(a, n, 0, 0);
            check(a, n, 10, 0);
            cases += 2;
        }
    }
    printf("%d cases passed\n", cases);
    return 0;
}
