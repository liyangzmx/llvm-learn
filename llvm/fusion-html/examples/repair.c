// Link with sum.c. Compare two placements of the missing closing bracket.
// All inputs here have length 4. All intermediate sums fit in int.
#include <stdio.h>

int sumPositive(int a[], int n);

int sumByIndexTest(int a[], int n) {
    int sum = 0;
    for (int i = 0; i < n; ++i) {
        if (a[i > 0])
            sum = sum + a[i];
    }
    return sum;
}

int main(void) {
    int samples[][4] = {{3, -2, 0, 5}, {0, 0, 7, 0}, {3, 2, 0, 5}};
    for (int k = 0; k < 3; ++k)
        printf("%d %d\n", sumPositive(samples[k], 4), sumByIndexTest(samples[k], 4));
    return 0;
}
