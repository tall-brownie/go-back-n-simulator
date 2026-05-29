#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define MAX_FRAMES 100
#define MAX_LOSS_TEXT 256

typedef struct {
    int values[MAX_FRAMES];
    int count;
} LossList;

static void parse_loss_list(const char *text, LossList *list) {
    char buffer[MAX_LOSS_TEXT];
    char *token;

    list->count = 0;
    strncpy(buffer, text, sizeof(buffer) - 1);
    buffer[sizeof(buffer) - 1] = '\0';

    token = strtok(buffer, ", ");
    while (token != NULL && list->count < MAX_FRAMES) {
        int value = atoi(token);
        if (value > 0) {
            list->values[list->count++] = value;
        }
        token = strtok(NULL, ", ");
    }
}

static int consume_loss(LossList *list, int frame) {
    int i;

    for (i = 0; i < list->count; i++) {
        if (list->values[i] == frame) {
            int j;
            for (j = i; j < list->count - 1; j++) {
                list->values[j] = list->values[j + 1];
            }
            list->count--;
            return 1;
        }
    }

    return 0;
}

static void print_window(int base, int next_frame, int total_frames, int window_size) {
    int i;
    int end = base + window_size - 1;

    if (end > total_frames) {
        end = total_frames;
    }

    printf("Sender window: [");
    for (i = base; i <= end; i++) {
        if (i < next_frame) {
            printf(" %d(sent)", i);
        } else {
            printf(" %d", i);
        }
    }
    printf(" ]\n");
}

int main(void) {
    int total_frames;
    int window_size;
    int timeout_ticks;
    int base = 1;
    int next_frame = 1;
    int expected_frame = 1;
    int time = 0;
    char lost_frames_text[MAX_LOSS_TEXT];
    char lost_acks_text[MAX_LOSS_TEXT];
    LossList lost_frames;
    LossList lost_acks;

    printf("Go-Back-N Sliding Window Protocol Simulator\n");
    printf("-------------------------------------------\n");

    printf("Enter total number of frames (1-%d): ", MAX_FRAMES);
    if (scanf("%d", &total_frames) != 1 || total_frames < 1 || total_frames > MAX_FRAMES) {
        printf("Invalid total frame count.\n");
        return 1;
    }

    printf("Enter sender window size: ");
    if (scanf("%d", &window_size) != 1 || window_size < 1 || window_size > total_frames) {
        printf("Invalid window size.\n");
        return 1;
    }

    printf("Enter timeout duration in ticks: ");
    if (scanf("%d", &timeout_ticks) != 1 || timeout_ticks < 1) {
        printf("Invalid timeout duration.\n");
        return 1;
    }

    getchar();
    printf("Enter data frames to lose once, comma separated (example: 3,7), or blank: ");
    fgets(lost_frames_text, sizeof(lost_frames_text), stdin);
    printf("Enter ACKs to lose once, comma separated (example: 2,5), or blank: ");
    fgets(lost_acks_text, sizeof(lost_acks_text), stdin);

    parse_loss_list(lost_frames_text, &lost_frames);
    parse_loss_list(lost_acks_text, &lost_acks);

    printf("\nSimulation started.\n\n");

    while (base <= total_frames) {
        int sent_any = 0;

        while (next_frame < base + window_size && next_frame <= total_frames) {
            printf("t=%02d | Sender sends frame %d\n", time, next_frame);
            next_frame++;
            sent_any = 1;
        }

        if (sent_any) {
            print_window(base, next_frame, total_frames, window_size);
        }

        printf("t=%02d | Receiver expects frame %d\n", time, expected_frame);

        if (consume_loss(&lost_frames, base)) {
            printf("t=%02d | Frame %d lost. Receiver discards later out-of-order frames.\n", time, base);
            time += timeout_ticks;
            printf("t=%02d | Timeout for frame %d. Sender goes back and retransmits from frame %d.\n\n", time, base, base);
            next_frame = base;
            continue;
        }

        printf("t=%02d | Receiver accepts frame %d\n", time, base);
        expected_frame = base + 1;

        if (consume_loss(&lost_acks, base)) {
            printf("t=%02d | ACK %d lost.\n", time, base);
            time += timeout_ticks;
            printf("t=%02d | Timeout waiting for ACK %d. Sender retransmits from frame %d.\n\n", time, base, base);
            next_frame = base;
            continue;
        }

        printf("t=%02d | Receiver sends cumulative ACK %d\n", time, base);
        printf("t=%02d | Sender slides window. Frame %d is acknowledged.\n\n", time, base);
        base++;
        time++;
    }

    printf("All %d frames transmitted successfully using Go-Back-N.\n", total_frames);
    return 0;
}
