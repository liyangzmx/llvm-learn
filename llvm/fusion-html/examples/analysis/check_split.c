#include <assert.h>
#include <stdio.h>

int sumAndCount(const int *, int, int *);

static void check(const int *a, int n) {
    int sum = 0, positive = 0, skipped = -1;
    for (int i = 0; i < n; ++i) {
        if (a[i] > 0) {
            ++positive;
            sum += a[i];
        }
    }
    int result = sumAndCount(a, n, &skipped);
    assert(result == sum && skipped == n - positive);
}

int main(void) {
    int a[6] = {3, -2, 0, 5}, skips = -1;
    int sum = sumAndCount(a, 4, &skips);
    assert(sum == 8 && skips == 2);
    printf("sum=%d  skipped=%d\n", sum, skips);
    check(NULL, 0);
    const int values[] = {-2, 0, 3, 5};
    int cases = 0;
    for (int n = 0, limit = 1; n <= 6; ++n, limit *= 4) {
        for (int k = 0; k < limit; ++k) {
            int digits = k;
            for (int i = 0; i < n; ++i, digits /= 4) a[i] = values[digits % 4];
            check(a, n);
            ++cases;
        }
    }
    printf("split edge: %d arrays plus sample and null input passed\n", cases);
    return 0;
}
